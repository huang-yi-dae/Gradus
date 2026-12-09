# 生产库导出、导入新加坡 Neon，并逐表核对。
#
# 用法：
#   $env:PROD_DATABASE_URL = '<旧库连接串>'
#   $env:SG_DATABASE_URL   = '<新加坡连接串>'
#   pwsh scripts/db-migrate-to-neon.ps1
#
# 依赖：Docker Desktop 已启动；镜像 postgres:18-alpine（服务端是 18.x，客户端必须同版本）。
# 说明：连接串只从环境变量读，不落盘、不写日志。dump 文件在 .local/migration/ 下，已被 git 忽略。

param(
  [string]$DumpName = "prod.dump",
  [switch]$SkipRestore
)

$ErrorActionPreference = "Stop"

if (-not $env:PROD_DATABASE_URL) { throw "缺少 PROD_DATABASE_URL" }
if (-not $env:SG_DATABASE_URL) { throw "缺少 SG_DATABASE_URL" }

$root = Split-Path -Parent $PSScriptRoot
$dumpDir = Join-Path $root ".local/migration"
New-Item -ItemType Directory -Force -Path $dumpDir | Out-Null

function Invoke-Pg {
  param([string]$Url, [string]$Sql)
  $out = docker run --rm postgres:18-alpine psql $Url -t -A -c $Sql
  if ($LASTEXITCODE -ne 0) { throw "psql 失败: $Sql" }
  return ($out | Out-String).Trim()
}

Write-Host "[1/4] 导出生产库" -ForegroundColor Cyan
docker run --rm -v "${dumpDir}:/dump" -e DBURL="$env:PROD_DATABASE_URL" postgres:18-alpine `
  sh -c "pg_dump `"`$DBURL`" --no-owner --no-privileges -Fc -f /dump/$DumpName"
if ($LASTEXITCODE -ne 0) { throw "pg_dump 失败" }
$dumpPath = Join-Path $dumpDir $DumpName
$size = [math]::Round((Get-Item $dumpPath).Length / 1KB, 1)
Write-Host "      完成：$DumpName ($size KB)"

if (-not $SkipRestore) {
  Write-Host "[2/4] 导入目标库（先清空 public 与 drizzle）" -ForegroundColor Cyan
  docker run --rm -v "${dumpDir}:/dump" -e SGURL="$env:SG_DATABASE_URL" postgres:18-alpine `
    sh -c "pg_restore --clean --if-exists --no-owner --no-privileges -d `"`$SGURL`" /dump/$DumpName"
  if ($LASTEXITCODE -ne 0) { throw "pg_restore 失败" }
  Write-Host "      完成"
}

Write-Host "[3/4] 逐表核对行数" -ForegroundColor Cyan
$tables = (Invoke-Pg $env:SG_DATABASE_URL "select table_name from information_schema.tables where table_schema='public' order by 1;") -split "`n"
$diff = 0
foreach ($t in $tables) {
  $t = $t.Trim()
  if (-not $t) { continue }
  $sql = 'select count(*) from public."' + $t + '";'
  $a = Invoke-Pg $env:PROD_DATABASE_URL $sql
  $b = Invoke-Pg $env:SG_DATABASE_URL $sql
  if ($a -eq $b) {
    Write-Host ("      {0,-24} {1,8}  OK" -f $t, $a)
  } else {
    Write-Host ("      {0,-24} {1,8} != {2}  DIFF" -f $t, $a, $b) -ForegroundColor Red
    $diff += 1
  }
}

Write-Host "[4/4] 核心表内容校验和" -ForegroundColor Cyan
foreach ($t in "users", "tasks", "subtasks", "ai_credit_grants", "redemption_codes") {
  $sql = "select left(md5(string_agg(x::text,'')),8) from (select * from public.""" + $t + """ order by 1) x;"
  $a = Invoke-Pg $env:PROD_DATABASE_URL $sql
  $b = Invoke-Pg $env:SG_DATABASE_URL $sql
  if ($a -eq $b) {
    Write-Host ("      {0,-24} {1}  OK" -f $t, $a)
  } else {
    Write-Host ("      {0,-24} {1} != {2}  DIFF" -f $t, $a, $b) -ForegroundColor Red
    $diff += 1
  }
}

$ledger = 'select count(*) from drizzle.__drizzle_migrations;'
$la = Invoke-Pg $env:PROD_DATABASE_URL $ledger
$lb = Invoke-Pg $env:SG_DATABASE_URL $ledger
Write-Host ("      {0,-24} {1} / {2}  {3}" -f "drizzle migrations", $la, $lb, $(if ($la -eq $lb) { "OK" } else { "DIFF" }))
if ($la -ne $lb) { $diff += 1 }

if ($diff -gt 0) {
  throw "存在 $diff 处差异，先排查再切流量"
}
Write-Host "`n全部一致，可以切 Vercel 环境变量与函数区域（见 docs/ops/neon-singapore-migration.md）。" -ForegroundColor Green

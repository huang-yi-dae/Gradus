# 迁移到新加坡 Neon + sin1 函数区

目标：把数据库与 Vercel 函数放到同一区域（新加坡 `ap-southeast-1` / `sin1`），
消掉当前「徐州 → 东京边缘 → 美东函数 → 俄亥俄库」的两段跨洋。

## 现状（2026-12-09）

| 部件 | 位置 | 说明 |
| --- | --- | --- |
| 边缘节点 | `hnd1` 东京 | 自动就近，不改 |
| 函数区域 | `iad1` 美东 | 要改成 `sin1` |
| 生产库 | Neon `us-east-2` 俄亥俄 | 要换成新加坡项目 |
| 域名 | `gradus.dpdns.org` → Vercel 任播 | 不动 |

已建好的目标库：Neon 项目 `gradus-sg`，区域 `aws-ap-southeast-1`，
2026-12-09 首次导入完成，15 张表行数与 5 张核心表校验和与生产一致，迁移账本 17 条。

## 为什么两个必须一起搬

只改函数区域，函数到库变成跨洋，`/app` 一屏多次查询会明显变慢。
两个同区后，函数到库是个位数毫秒。

## 切换步骤

### 1. 准备（不改线上）

```powershell
# 生产库导出（Postgres 18 客户端，Neon 服务端是 18.7）
docker run --rm -v "$PWD\.local\migration:/dump" -e DBURL="$env:PROD_DATABASE_URL" `
  postgres:18-alpine sh -c 'pg_dump "$DBURL" --no-owner --no-privileges -Fc -f /dump/prod.dump'
```

### 2. 导入目标库并核对

```powershell
# 清空目标库的 public 与 drizzle schema 后重导，避免残留
docker run --rm -v "$PWD\.local\migration:/dump" -e SGURL="$env:SG_DATABASE_URL" `
  postgres:18-alpine sh -c 'pg_restore --clean --if-exists --no-owner --no-privileges -d "$SGURL" /dump/prod.dump'
```

核对项：

- 15 张表逐表 `count(*)` 相等
- `users / tasks / subtasks / ai_credit_grants / redemption_codes` 的 `md5(string_agg(...))` 相等
- `drizzle.__drizzle_migrations` 条数相等

脚本见 `scripts/db-migrate-to-neon.ps1`，一条命令跑完四步并打印对照表。

### 3. 切 Vercel（面板，两条一起改再一次部署）

1. Project → Settings → Functions → Function Regions 勾 `Singapore (sin1)`，保存。
2. Project → Settings → Environment Variables → `DATABASE_URL`（Production）改为新加坡连接串。
3. Deployments → 最近一次 → Redeploy。

顺序要点：两处都改完再 Redeploy，只部署一次，避免出现「函数在新加坡、库在俄亥俄」的中间态。

### 4. 切换后验证

```powershell
curl.exe -sI https://gradus.dpdns.org/ | Select-String 'x-vercel-id'   # 期望 sin1::sin1
curl.exe -s -o NUL -w 'ttfb=%{time_starttransfer}s\n' https://gradus.dpdns.org/
```

再看三处读库的页面：`/`、`/certificate/<编号>`、登录后的 `/app`。
首页首字节目标 200 到 350ms，`/app` 首屏目标 1s 内。

### 5. 回滚

Vercel 面板把 `DATABASE_URL` 改回旧值、区域改回 `iad1`，Redeploy。
旧库在切换后至少保留 7 天，确认无写入异常再删。

## 风险与注意

- 切换是「短停机」：从最后一次 dump 到 Redeploy 完成之间产生的新数据会丢。
  低峰期操作，窗口控制在 5 分钟内；或者切换前 1 分钟再导一次增量。
- 新加坡项目默认开启连接池（`-pooler` 串），与现有 `postgres` 客户端兼容。
- Neon 免费额度按项目算，旧项目确认无用后及时删除，避免额度重复占用。
- 函数区域改动要重新部署才生效，面板会提示。

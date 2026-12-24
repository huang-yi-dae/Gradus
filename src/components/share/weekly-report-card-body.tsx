import type { Level } from "@/lib/growth";
import { BLOOM_CONFIG } from "@/lib/design-tokens";
import { CARD } from "./share-card-palette";

export interface BloomRow {
  lvl: number;
  total: number;
  pct: number;
}

export interface ReportTaskSummary {
  title: string;
  completedCount: number;
  totalCount: number;
}

interface Props {
  period: "daily" | "weekly";
  todayCount: number;
  weekCount: number;
  streakDays: number;
  totalCompleted: number;
  level?: Level;
  bloomRows: BloomRow[];
  recentTasks?: ReportTaskSummary[];
  todayStr: string;
}

/** 学习日报 / 周报分享卡：紧凑无多余条文，底部自适应高度不留空。 */
export function WeeklyReportCardBody({
  period,
  todayCount,
  weekCount,
  streakDays,
  totalCompleted,
  level,
  bloomRows,
  recentTasks = [],
  todayStr,
}: Props) {
  const isDaily = period === "daily";
  const heroValue = isDaily ? todayCount : weekCount;
  const heroLabel = isDaily ? "今日完成阶段" : "本周完成阶段";
  const badgeText = isDaily ? "学习日报" : "学习周报";
  const visibleTasks = recentTasks.slice(0, 4);
  const totalBloomTasks = bloomRows.reduce((sum, r) => sum + r.total, 0);

  const subMetrics = [
    { label: "连续专注", value: `${streakDays} 天`, color: CARD.seal },
    { label: "累计完成", value: `${totalCompleted} 阶`, color: CARD.indigo },
    { label: "当前段位", value: level?.name ?? "起步", color: CARD.ochre },
  ];

  return (
    <>
      <header className="relative flex items-center justify-between gap-2.5 px-5 pt-4">
        <div className="flex items-center gap-2">
          <span
            className="flex size-7 flex-none items-center justify-center rounded-tile"
            style={{ background: CARD.paper, border: `1px solid ${CARD.line}` }}
          >
            <svg width="18" height="18" viewBox="0 0 32 32" fill="none" aria-hidden="true">
              <rect x="3" y="22.5" width="13" height="4.8" rx="1.2" fill={CARD.bloom[1]} />
              <rect x="9.5" y="13.6" width="13" height="4.8" rx="1.2" fill={CARD.bloom[3]} />
              <rect x="16" y="4.7" width="13" height="4.8" rx="1.2" fill={CARD.bloom[4]} />
            </svg>
          </span>
          <div>
            <div style={{ fontSize: 11, letterSpacing: "0.14em", fontWeight: 800, color: CARD.ink }}>
              拾级 · GRADUS
            </div>
            <div style={{ fontSize: 8.5, color: CARD.subtle, marginTop: 1 }}>{todayStr}</div>
          </div>
        </div>
        <span
          className="rounded-pill px-2.5 py-0.5 font-bold"
          style={{
            border: `1px solid ${CARD.line}`,
            background: CARD.soft,
            color: CARD.ink,
            fontSize: 9.5,
          }}
        >
          {badgeText}
        </span>
      </header>

      <div className="relative px-5 pt-4 pb-5">
        <div
          className="rounded-field p-4"
          style={{
            border: `1px solid ${CARD.line}`,
            background: CARD.soft,
          }}
        >
          <div style={{ display: "flex", alignItems: "baseline", gap: 6 }}>
            <span style={{ fontSize: 34, lineHeight: 1, fontWeight: 900, color: CARD.ink, letterSpacing: "-0.03em" }}>
              {heroValue}
            </span>
            <span style={{ fontSize: 11, fontWeight: 600, color: CARD.muted }}>{heroLabel}</span>
          </div>

          <div
            style={{
              marginTop: 12,
              paddingTop: 10,
              borderTop: `1px solid ${CARD.line}`,
              display: "grid",
              gridTemplateColumns: "repeat(3, 1fr)",
              gap: 8,
            }}
          >
            {subMetrics.map((m) => (
              <div key={m.label}>
                <div style={{ fontSize: 8.5, color: CARD.subtle }}>{m.label}</div>
                <div style={{ marginTop: 2, fontSize: 13, fontWeight: 800, color: m.color }}>{m.value}</div>
              </div>
            ))}
          </div>
        </div>

        {visibleTasks.length > 0 ? (
          <div style={{ marginTop: 14 }}>
            <div style={{ fontSize: 9, letterSpacing: "0.08em", color: CARD.subtle }}>推进中的学习计划</div>
            <div style={{ marginTop: 7, display: "flex", flexDirection: "column", gap: 7 }}>
              {visibleTasks.map((task) => {
                const pct = task.totalCount > 0 ? Math.round((task.completedCount / task.totalCount) * 100) : 0;
                return (
                  <div key={task.title}>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                      <span
                        style={{
                          fontSize: 11,
                          fontWeight: 600,
                          color: CARD.ink,
                          whiteSpace: "nowrap",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                        }}
                      >
                        {task.title}
                      </span>
                      <span style={{ fontSize: 9.5, color: CARD.subtle, flex: "none", fontVariantNumeric: "tabular-nums" }}>
                        {task.completedCount}/{task.totalCount}
                      </span>
                    </div>
                    <div style={{ marginTop: 4, height: 4, borderRadius: 999, background: CARD.line, overflow: "hidden" }}>
                      <div style={{ height: "100%", width: `${pct}%`, borderRadius: 999, background: CARD.ink }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : null}

        {bloomRows.length > 0 && totalBloomTasks > 0 ? (
          <div style={{ marginTop: 14 }}>
            <div style={{ fontSize: 9, letterSpacing: "0.08em", color: CARD.subtle }}>阶段分布</div>
            <div style={{ marginTop: 7, display: "flex", height: 7, borderRadius: 999, overflow: "hidden", gap: 2 }}>
              {bloomRows.map((row) => (
                <span
                  key={row.lvl}
                  style={{
                    flex: row.total,
                    background: CARD.bloom[row.lvl as 1 | 2 | 3 | 4 | 5 | 6],
                    opacity: row.pct > 0 ? 1 : 0.28,
                  }}
                />
              ))}
            </div>
            <div
              style={{
                marginTop: 8,
                display: "grid",
                gridTemplateColumns: "repeat(2, 1fr)",
                gap: "5px 12px",
              }}
            >
              {bloomRows.map((row) => (
                <div key={row.lvl} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 6 }}>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: 9.5, color: CARD.muted }}>
                    <span
                      style={{
                        width: 6,
                        height: 6,
                        borderRadius: 2,
                        background: CARD.bloom[row.lvl as 1 | 2 | 3 | 4 | 5 | 6],
                        flex: "none",
                      }}
                    />
                    {BLOOM_CONFIG[row.lvl as keyof typeof BLOOM_CONFIG].name}
                  </span>
                  <span style={{ fontSize: 9, color: CARD.subtle, fontVariantNumeric: "tabular-nums" }}>
                    {row.pct}% · {row.total}
                  </span>
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </>
  );
}

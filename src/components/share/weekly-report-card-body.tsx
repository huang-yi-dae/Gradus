import type { Level } from "@/lib/growth";
import { BLOOM_CONFIG } from "@/lib/design-tokens";
import { CARD } from "./share-card-palette";

export interface BloomRow {
  lvl: number;
  total: number;
  pct: number;
}

interface Props {
  streakDays: number;
  weekCount: number;
  totalCompleted: number;
  level?: Level;
  bloomRows: BloomRow[];
  quote?: string;
}

/** 学习周报卡片：与结业证书同一张纸、同一套六色色谱，只是内容换成周维度。 */
export function WeeklyReportCardBody({ streakDays, weekCount, totalCompleted, level, bloomRows, quote }: Props) {
  const metrics = [
    { label: "连续专注", value: `${streakDays}`, unit: "天", color: CARD.seal },
    { label: "本周达成", value: `${weekCount}`, unit: "个任务", color: CARD.jade },
    { label: "累计通关", value: `${totalCompleted}`, unit: "阶段", color: CARD.indigo },
    { label: "认知段位", value: level?.name ?? "起步", unit: "", color: CARD.ochre },
  ];

  return (
    <>
      <header style={{ display: "flex", alignItems: "center", gap: 9, padding: "18px 22px 0", position: "relative" }}>
        <span
          style={{
            width: 30,
            height: 30,
            borderRadius: 9,
            background: CARD.ink,
            color: CARD.paper,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 14,
            fontWeight: 800,
          }}
        >
          级
        </span>
        <div>
          <div style={{ fontSize: 11, letterSpacing: "0.16em", fontWeight: 700, color: CARD.muted }}>
            GRADUS · 拾级
          </div>
          <div style={{ fontSize: 9, color: CARD.subtle, marginTop: 2 }}>布鲁姆认知阶梯自学规划</div>
        </div>
      </header>

      <div style={{ flex: 1, padding: "18px 22px 0", position: "relative" }}>
        <span
          style={{
            display: "inline-block",
            padding: "4px 9px",
            borderRadius: 999,
            border: `1px solid ${CARD.accent}`,
            background: CARD.accentSoft,
            color: CARD.accentInk,
            fontSize: 9.5,
            fontWeight: 700,
            letterSpacing: "0.04em",
          }}
        >
          自主学习进阶周报
        </span>
        <div style={{ marginTop: 12, fontSize: 21, lineHeight: 1.35, fontWeight: 800 }}>认知攀登 · 本周学习档案</div>

        <div style={{ marginTop: 14, display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 8 }}>
          {metrics.map((metric) => (
            <div
              key={metric.label}
              style={{
                padding: "10px 12px",
                border: `1px solid ${CARD.line}`,
                borderRadius: 12,
                background: CARD.soft,
              }}
            >
              <div style={{ fontSize: 8.5, letterSpacing: "0.1em", color: CARD.subtle }}>{metric.label}</div>
              <div style={{ marginTop: 4, display: "flex", alignItems: "baseline", gap: 3 }}>
                <span style={{ fontSize: 19, fontWeight: 800, color: metric.color }}>{metric.value}</span>
                {metric.unit ? <span style={{ fontSize: 9.5, color: CARD.muted }}>{metric.unit}</span> : null}
              </div>
            </div>
          ))}
        </div>

        {bloomRows.length ? (
          <div style={{ marginTop: 16 }}>
            <div style={{ fontSize: 9, letterSpacing: "0.1em", color: CARD.subtle }}>布鲁姆认知阶梯结构</div>
            <div style={{ marginTop: 8, display: "flex", flexDirection: "column", gap: 7 }}>
              {bloomRows.map((row) => (
                <div key={row.lvl} style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <span style={{ width: 62, flex: "none", fontSize: 9.5, color: CARD.muted }}>
                    {BLOOM_CONFIG[row.lvl as keyof typeof BLOOM_CONFIG].name}
                  </span>
                  <span style={{ flex: 1, height: 6, borderRadius: 999, background: CARD.line, overflow: "hidden" }}>
                    <span
                      style={{
                        display: "block",
                        height: "100%",
                        width: `${row.pct}%`,
                        borderRadius: 999,
                        background: CARD.bloom[row.lvl as 1 | 2 | 3 | 4 | 5 | 6],
                      }}
                    />
                  </span>
                  <span style={{ width: 52, flex: "none", textAlign: "right", fontSize: 9, color: CARD.subtle }}>
                    {row.pct}% · {row.total}
                  </span>
                </div>
              ))}
            </div>
          </div>
        ) : null}

        {quote ? (
          <div
            style={{
              marginTop: 16,
              padding: "10px 12px",
              borderRadius: 10,
              borderLeft: `3px solid ${CARD.jade}`,
              background: CARD.soft,
              fontSize: 10.5,
              lineHeight: 1.7,
              color: CARD.muted,
            }}
          >
            “{quote}”
          </div>
        ) : null}
      </div>

      <footer
        style={{
          marginTop: 14,
          padding: "12px 22px 18px",
          borderTop: `1px solid ${CARD.line}`,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          position: "relative",
        }}
      >
        <span style={{ fontSize: 8.5, color: CARD.jade }}>数据来自真实的子阶段完成记录</span>
        <span style={{ fontSize: 8.5, letterSpacing: "0.14em", color: CARD.subtle, fontWeight: 700 }}>GRADUS</span>
      </footer>
    </>
  );
}

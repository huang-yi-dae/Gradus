import { Check } from "lucide-react";

import type { Subtask } from "@/lib/db/schema";
import { CARD } from "./share-card-palette";

interface Props {
  taskTitle: string;
  code: string | null;
  completedCount: number;
  totalSubtasks: number;
  deepWorkHours?: number;
  totalDays?: number;
  subtasks: Subtask[];
  todayStr: string;
}

const METRIC_LABEL_STYLE = {
  fontSize: 8.5,
  letterSpacing: "0.08em",
  color: CARD.subtle,
} as const;

function CardLogoMark() {
  return (
    <span
      style={{
        width: 30,
        height: 30,
        borderRadius: 9,
        background: CARD.paper,
        border: `1px solid ${CARD.line}`,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        flex: "none",
      }}
    >
      <svg width="20" height="20" viewBox="0 0 32 32" fill="none" aria-hidden="true">
        <rect x="3" y="22.5" width="13" height="4.8" rx="1.2" fill={CARD.bloom[1]} />
        <rect x="9.5" y="13.6" width="13" height="4.8" rx="1.2" fill={CARD.bloom[3]} />
        <rect x="16" y="4.7" width="13" height="4.8" rx="1.2" fill={CARD.bloom[4]} />
      </svg>
    </span>
  );
}

/** 结业证书卡片：只保留核心指标（完成子阶段 / 深度专注 / 花费天数）与全部子阶段内容，去除多余条文。 */
export function CertificateCardBody({
  taskTitle,
  code,
  completedCount,
  totalSubtasks,
  deepWorkHours,
  totalDays,
  subtasks,
  todayStr,
}: Props) {
  const days =
    totalDays && totalDays > 0
      ? totalDays
      : subtasks.reduce((sum, s) => sum + Math.max(0, s.durationDays ?? 0), 0);

  const metrics = [
    {
      label: "完成子阶段",
      value: `${completedCount}/${totalSubtasks}`,
      color: CARD.indigo,
    },
    {
      label: "深度专注",
      value: deepWorkHours === undefined ? "待记录" : `${deepWorkHours.toFixed(1)} 小时`,
      color: CARD.ochre,
    },
    {
      label: "花费天数",
      value: days > 0 ? `${days} 天` : "待记录",
      color: CARD.seal,
    },
  ];

  return (
    <>
      <header
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 10,
          padding: "18px 22px 0",
          position: "relative",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
          <CardLogoMark />
          <div style={{ fontSize: 12, letterSpacing: "0.14em", fontWeight: 800, color: CARD.ink }}>
            拾级 · GRADUS
          </div>
        </div>
        {code ? (
          <div style={{ textAlign: "right" }}>
            <div style={{ fontSize: 8, letterSpacing: "0.08em", color: CARD.subtle }}>证书编号</div>
            <div
              style={{
                marginTop: 2,
                fontSize: 9.5,
                fontFamily: "var(--font-mono, ui-monospace)",
                letterSpacing: "0.04em",
                color: CARD.muted,
              }}
            >
              {code}
            </div>
          </div>
        ) : null}
      </header>

      <div style={{ flex: 1, padding: "16px 22px 0", position: "relative" }}>
        <div
          style={{
            fontSize: 21,
            lineHeight: 1.35,
            fontWeight: 800,
            letterSpacing: "-0.01em",
            color: CARD.ink,
          }}
        >
          「{taskTitle || "自主学习规划"}」
        </div>

        <div
          style={{
            marginTop: 14,
            display: "grid",
            gridTemplateColumns: "repeat(3, 1fr)",
            border: `1px solid ${CARD.line}`,
            borderRadius: 12,
            background: CARD.soft,
            overflow: "hidden",
          }}
        >
          {metrics.map((metric, index) => (
            <div
              key={metric.label}
              style={{
                padding: "10px 8px",
                textAlign: "center",
                borderLeft: index === 0 ? "none" : `1px solid ${CARD.line}`,
              }}
            >
              <div style={METRIC_LABEL_STYLE}>{metric.label}</div>
              <div style={{ marginTop: 4, fontSize: 13, fontWeight: 800, color: metric.color }}>
                {metric.value}
              </div>
            </div>
          ))}
        </div>

        {subtasks.length > 0 ? (
          <div style={{ marginTop: 14 }}>
            <div style={{ fontSize: 9, letterSpacing: "0.08em", color: CARD.subtle }}>
              共 {subtasks.length} 个子阶段
            </div>
            <div style={{ marginTop: 7, display: "flex", flexDirection: "column", gap: 6 }}>
              {subtasks.map((task) => (
                <div key={task.id} style={{ display: "flex", alignItems: "flex-start", gap: 7 }}>
                  <span
                    style={{
                      width: 14,
                      height: 14,
                      marginTop: 1,
                      borderRadius: 999,
                      flex: "none",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      background: task.completed ? CARD.jade : "transparent",
                      border: `1px solid ${task.completed ? CARD.jade : CARD.line}`,
                      color: CARD.surface,
                    }}
                  >
                    {task.completed ? <Check size={9} strokeWidth={2} /> : null}
                  </span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div
                      style={{
                        fontSize: 11,
                        fontWeight: 600,
                        color: task.completed ? CARD.ink : CARD.muted,
                        lineHeight: 1.4,
                      }}
                    >
                      {task.title}
                    </div>
                    {task.description ? (
                      <div
                        style={{
                          marginTop: 2,
                          fontSize: 9.5,
                          color: CARD.subtle,
                          lineHeight: 1.45,
                        }}
                      >
                        {task.description}
                      </div>
                    ) : null}
                  </div>
                  <span style={{ fontSize: 9.5, color: CARD.subtle, flex: "none", marginTop: 1 }}>
                    {task.durationDays} 天
                  </span>
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </div>

      <footer
        style={{
          marginTop: 16,
          padding: "12px 22px 16px",
          borderTop: `1px solid ${CARD.line}`,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 10,
          position: "relative",
        }}
      >
        <div>
          <div style={{ fontSize: 9, letterSpacing: "0.08em", color: CARD.subtle }}>结业日期</div>
          <div style={{ marginTop: 3, fontSize: 11, fontWeight: 700, color: CARD.ink }}>{todayStr}</div>
        </div>
        <div
          style={{
            width: 56,
            height: 56,
            borderRadius: 999,
            border: `2px solid ${CARD.seal}`,
            color: CARD.seal,
            transform: "rotate(-8deg)",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: 1,
            flex: "none",
          }}
        >
          <span style={{ fontSize: 10, fontWeight: 800, letterSpacing: "0.06em" }}>拾级结业</span>
          <span style={{ fontSize: 7.5, fontWeight: 700, letterSpacing: "0.14em" }}>GRADUS</span>
        </div>
      </footer>
    </>
  );
}

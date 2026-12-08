import { Check } from "lucide-react";

import type { Subtask } from "@/lib/db/schema";
import { CARD } from "./share-card-palette";

interface Props {
  taskTitle: string;
  code: string | null;
  completedCount: number;
  totalSubtasks: number;
  deepWorkHours?: number;
  bloomMax: number | null;
  subtasks: Subtask[];
  todayStr: string;
}

const METRIC_LABEL_STYLE = {
  fontSize: 8.5,
  letterSpacing: "0.1em",
  color: CARD.subtle,
} as const;

/** 结业证书卡片：导出成像的那一张，全部尺寸写死，随视口缩放只靠外层。 */
export function CertificateCardBody({
  taskTitle,
  code,
  completedCount,
  totalSubtasks,
  deepWorkHours,
  bloomMax,
  subtasks,
  todayStr,
}: Props) {
  const preview = subtasks.slice(0, 4);
  const rest = subtasks.length - preview.length;
  const levelCounts = [1, 2, 3, 4, 5, 6].map((lvl) => subtasks.filter((s) => s.bloomLevel === lvl).length);
  const hasBands = levelCounts.some((count) => count > 0);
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
      label: "布鲁姆阶梯",
      value: bloomMax ? `第 1 至 ${bloomMax} 阶` : "未标注",
      color: bloomMax ? CARD.bloom[bloomMax as 1 | 2 | 3 | 4 | 5 | 6] : CARD.muted,
    },
  ];

  return (
    <>
      <header
        style={{
          display: "flex",
          alignItems: "flex-start",
          justifyContent: "space-between",
          gap: 10,
          padding: "18px 22px 0",
          position: "relative",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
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
        </div>
        {code ? (
          <div style={{ textAlign: "right" }}>
            <div style={{ fontSize: 8, letterSpacing: "0.1em", color: CARD.subtle }}>证书编号</div>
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
          认知阶梯通关结业认证
        </span>

        <div
          style={{
            marginTop: 12,
            fontSize: 21,
            lineHeight: 1.35,
            fontWeight: 800,
            letterSpacing: "-0.01em",
          }}
        >
          「{taskTitle || "自主学习规划"}」
        </div>
        <div style={{ marginTop: 6, fontSize: 10.5, color: CARD.muted, lineHeight: 1.6 }}>
          全部子阶段均已通关，按认知阶梯逐级攀登完成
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

        {preview.length ? (
          <div style={{ marginTop: 14 }}>
            <div style={{ fontSize: 9, letterSpacing: "0.1em", color: CARD.subtle }}>攀登轨迹</div>
            <div style={{ marginTop: 6, display: "flex", flexDirection: "column", gap: 5 }}>
              {preview.map((task) => (
                <div key={task.id} style={{ display: "flex", alignItems: "center", gap: 7 }}>
                  <span
                    style={{
                      width: 14,
                      height: 14,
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
                  <span
                    style={{
                      flex: 1,
                      minWidth: 0,
                      fontSize: 11,
                      color: task.completed ? CARD.ink : CARD.muted,
                      whiteSpace: "nowrap",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                    }}
                  >
                    {task.title}
                  </span>
                  <span style={{ fontSize: 9.5, color: CARD.subtle, flex: "none" }}>
                    {task.durationDays} 天
                  </span>
                </div>
              ))}
            </div>
            {rest > 0 ? (
              <div style={{ marginTop: 6, fontSize: 9.5, color: CARD.subtle }}>
                及其他 {rest} 个渐进认知阶段全部通关
              </div>
            ) : null}
          </div>
        ) : null}

        {hasBands ? (
          <div style={{ marginTop: 14 }}>
            <div style={{ fontSize: 9, letterSpacing: "0.1em", color: CARD.subtle }}>六阶时间色谱</div>
            <div style={{ marginTop: 7, display: "flex", gap: 4 }}>
              {levelCounts.map((count, index) => {
                const level = (index + 1) as 1 | 2 | 3 | 4 | 5 | 6;
                return (
                  <div key={level} style={{ flex: 1 }}>
                    <div
                      style={{
                        height: 6,
                        borderRadius: 999,
                        background: count > 0 ? CARD.bloom[level] : CARD.line,
                      }}
                    />
                    <div style={{ marginTop: 4, fontSize: 8, textAlign: "center", color: CARD.subtle }}>
                      {count > 0 ? `第 ${level} 阶 · ${count}` : `第 ${level} 阶`}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : null}
      </div>

      <footer
        style={{
          marginTop: 14,
          padding: "12px 22px 18px",
          borderTop: `1px solid ${CARD.line}`,
          display: "flex",
          alignItems: "flex-end",
          justifyContent: "space-between",
          gap: 10,
          position: "relative",
        }}
      >
        <div>
          <div style={{ fontSize: 9, letterSpacing: "0.08em", color: CARD.subtle }}>认证日期</div>
          <div style={{ marginTop: 3, fontSize: 11, fontWeight: 700, color: CARD.ink }}>{todayStr}</div>
          <div style={{ marginTop: 6, fontSize: 8.5, color: CARD.jade, lineHeight: 1.5 }}>
            通过「拾级」布鲁姆认知阶梯抗编造核查
          </div>
        </div>
        <div
          style={{
            width: 64,
            height: 64,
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
          <span style={{ fontSize: 10.5, fontWeight: 800, letterSpacing: "0.06em" }}>拾级认证</span>
          <span style={{ fontSize: 8, fontWeight: 700, letterSpacing: "0.16em" }}>MASTER</span>
        </div>
      </footer>
    </>
  );
}

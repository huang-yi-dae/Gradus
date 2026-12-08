import { ImageResponse } from 'next/og';

export const alt = "拾级 · AI 学习任务规划器";
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

const appName = "拾级";
const descriptionLines = [
  "说出学习目标，自动拆成按认知层级排期、",
  "每天可执行的子任务。",
] as const;

/** 时间色谱六阶（与落地页、应用内同一套色值） */
const LEVELS = [
  { label: "识记", color: "#789888" },
  { label: "理解", color: "#B8A65D" },
  { label: "应用", color: "#CC8438" },
  { label: "分析", color: "#D84C32" },
  { label: "评估", color: "#A45B46" },
  { label: "创造", color: "#344C67" },
] as const;

/** 语义 Token（与落地页同一套：cream / ink / text-3 / bd-card / error） */
const TOKEN = {
  cream: '#F5F2EA',
  card: '#FFFFFF',
  line: '#E6E1D3',
  ink: '#111111',
  subtle: '#6E6B62',
  error: '#A8331B',
};

/**
 * 品牌标识：三级台阶（顶点朱红）——与应用内顶栏、落地页同一套。
 * 用 div 直接画，不嵌 base64 位图：换标识不用重新生成 PNG。
 */
const brandMark = (
  <div style={{ display: 'flex', alignItems: 'flex-end', gap: 10 }}>
    <div style={{ width: 28, height: 38, background: TOKEN.ink }} />
    <div style={{ width: 28, height: 79, background: TOKEN.ink }} />
    <div style={{ width: 28, height: 120, background: TOKEN.error }} />
  </div>
);

export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          background: TOKEN.cream,
          color: TOKEN.ink,
          padding: '76px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center' }}>
          <div
            style={{
              width: 168,
              height: 168,
              borderRadius: 40,
              background: TOKEN.card,
              border: `1px solid ${TOKEN.line}`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              overflow: 'hidden',
              marginRight: 44,
            }}
          >
            {brandMark}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
            <div style={{ fontSize: 76, fontWeight: 800, lineHeight: 1.05 }}>{appName}</div>
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                fontSize: 34,
                lineHeight: 1.5,
                color: TOKEN.subtle,
                marginTop: 22,
              }}
            >
              {descriptionLines.map((line) => (
                <div key={line}>{line}</div>
              ))}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', width: '100%' }}>
            {LEVELS.map((level) => (
              <div
                key={level.label}
                style={{ flex: 1, height: 12, background: level.color }}
              />
            ))}
          </div>
          <div style={{ display: 'flex', width: '100%', marginTop: 12 }}>
            {LEVELS.map((level) => (
              <div
                key={level.label}
                style={{ flex: 1, fontSize: 22, color: TOKEN.subtle }}
              >
                {level.label}
              </div>
            ))}
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', fontSize: 28, color: TOKEN.subtle }}>
          <div
            style={{
              width: 18,
              height: 18,
              borderRadius: 999,
              background: TOKEN.error,
              marginRight: 14,
            }}
          />
          自托管 · 数据留在你自己的库里
        </div>
      </div>
    ),
    size,
  );
}

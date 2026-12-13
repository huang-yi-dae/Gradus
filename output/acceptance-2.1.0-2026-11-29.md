# Gradus 2.1.0 验收报告

- 验收日期：2026-11-29。
- 本地基线：main，`ea5196405ee8b184e2bd5007e8b9b3997953863c`。
- 线上对象：https://talk-task.vercel.app/ 。首页实际显示 2.1.0 和“时间色谱设计系统落地，购买到账自动核对”；未取得部署 SHA，不能证明线上所有文件均与本地 HEAD 一致。
- 范围：时间色谱 UI、PAYATHON 爱猹收支付体验与权益核对、自动化门禁。
- 本轮仅验收，没有修复、提交、部署、真实付款、AI 扣次或直接生产数据库操作；保留原有未跟踪文件。

## 一、总判定

**不通过完整验收：主体实现已落地，但不能认定“新 UI 与支付问题全部正确完成”。**

| 领域 | 判定 | 说明 |
| --- | --- | --- |
| 新 UI 主体 | 已落地，完整交互验收待补 | 线上首页和四视图能渲染新文案；读取到暖纸底与衬线标题样式。缺失层级、零额度提交等仍有边界问题。 |
| 桌面扫码入口 | 代码实现存在，实测待补 | 购买分支已改为二维码弹层；本轮未完成实际点击、二维码扫码与付款。 |
| 支付回跳三态 | 已实现，但成功判据不合格 | 已有权益会被当成本次支付成功；本轮线上直接打开回跳页即可复现。 |
| 返回 App 自动核对 | 不完整 | 只有一次检查和焦点/可见性事件触发，没有持续等待延迟到账的重试。 |
| 工程质量门禁 | 大部分通过 | 单测、lint、构建、安全测试通过；色值审计仍失败。 |
| 真实支付闭环 | 本轮未验收 | 查询到了现有 10 次包余额，不等于验证了本次付款、增加额度、生成扣次与退款。 |

## 二、本次新跑的检查

| 检查 | 实际结果 | 证据 |
| --- | --- | --- |
| `bun run test` | 240 通过、5 跳过、0 失败；593 次断言、48 个文件 | [测试日志](file:///D:/Develop/黑客松/Gradus/output/acceptance-20261129-tests.log#L368) |
| `bun run lint` | 0 错误、9 警告 | [lint 日志](file:///D:/Develop/黑客松/Gradus/output/acceptance-20261129-lint.log#L28) |
| `bun run build` | 编译、TypeScript、41 个静态页生成均通过；存在 middleware 弃用警告 | [构建日志](file:///D:/Develop/黑客松/Gradus/output/acceptance-20261129-build.log#L13) |
| `bun run test:security` | 35 项通过，另两个隔离鉴权路由探针通过 | [安全日志](file:///D:/Develop/黑客松/Gradus/output/acceptance-20261129-security.log#L52) |
| `ds:tokens` | 退出码 0；949 处/77 文件存量问题，未超基线；不是零违规 | [设计检查汇总](file:///D:/Develop/黑客松/Gradus/output/acceptance-20261129-design.json) |
| `ds:imports` | 退出码 0，0 违规 | 同上 |
| `ds:vars` | 退出码 0；6 处未注册变量、32 个零引用 Token | 同上 |
| `audit:colors` | 退出码 1，1 项回归 | [色值日志](file:///D:/Develop/黑客松/Gradus/output/acceptance-20261129-audit-colors.log) |

本地环境的数据库配置被确认指向外部地址，生产配置另有无效占位值。测试和构建通过进程变量改用本机不可连接的隔离连接串，未修改环境文件；数据库集成测试未开启。5 个跳过项主要是依赖数据库的账户集成场景。

## 三、需要修复的发现

### 1. P1：已有余额被当作本次支付成功——线上已复现

本轮没有发起购买或付款，只打开 `/payment/return?sku=pack10`，接口返回 200，页面显示“支付成功 · 权益已到账”，剩余 10 次。

[成功推导函数:17](file:///D:/Develop/黑客松/Gradus/src/lib/commerce/watcha-return-state.ts#L17) 只判断 `granted` 或 `remaining > 0`，没有本次交易或新增权益证据。自动核对器也采用同一判断并清除待核对标记；若尚无权益，还会直接提示“付款已收到”，即使用户只是打开购买入口后取消。

- [自动核对器:43–52](file:///D:/Develop/黑客松/Gradus/src/components/membership/pending-watcha-purchase-watcher.tsx#L43)
- [本轮线上证据](file:///D:/Develop/黑客松/Gradus/output/acceptance-20261129-return-pack10.json)
- [内存复现结果](file:///D:/Develop/黑客松/Gradus/output/acceptance-20261129-reproductions.json)

**影响：**复购、取消付款等场景会误导用户，并提前结束本次购买核对。这是确认语义错误，本轮未发现或证明资金丢失、重复扣款。

**验收要求：**区分“账号已有权益”和“本次付款已确认”；没有交易确认依据时，不得宣称收到付款。仅比较余额增量也不能完全替代交易凭证（存在并发消费等情况）。

### 2. P2：返回应用只查一次，延迟到账不会持续自动核对

[自动核对器:61–76](file:///D:/Develop/黑客松/Gradus/src/components/membership/pending-watcha-purchase-watcher.tsx#L61) 仅注册首次延迟检查、`focus` 和 `visibilitychange`，没有后续定时重试，也没有监听本标签页新增购买标记。

- 手机切回时仍未到账：继续留在应用内数分钟，不会再次自动查询。
- 桌面打开二维码后一直保持页面可见：手机扫码付款不一定产生桌面焦点变化，核对不会启动。
- 回跳页自身有轮询，但不能代替“根本没有回跳”的路径。

**验收要求：**新增购买意图应启动有上限的核对；覆盖延迟到账、查询失败恢复和保持前台不切换的桌面扫码场景。

### 3. P2：移动端返回原页面，购买按钮仍处于禁用状态

[购买组件:36–55](file:///D:/Develop/黑客松/Gradus/src/components/membership/watcha-purchase-tab.tsx#L36) 设置 `busySku` 后，移动分支 `location.assign` 随即返回，没有恢复状态；[按钮:81](file:///D:/Develop/黑客松/Gradus/src/components/membership/watcha-purchase-tab.tsx#L81) 因此持续禁用。

**条件：**深链唤起后页面未卸载，用户取消付款或手动切回。需要关闭重开会员中心或刷新才能恢复。深链不能唤起、但未同步抛错时，也没有约定的超时回退。

**证据级别：**代码路径确认，尚未在真实手机重现。

### 4. P2：待核对购买标记未按账号隔离

[标记结构:11–20](file:///D:/Develop/黑客松/Gradus/src/lib/commerce/pending-purchase.ts#L11) 全站共用一个 localStorage key，只存 SKU、时间与提示状态，不存账号身份。

**条件：**A 发起购买后，同一浏览器切换为有余额的 B，再触发核对，会拿 B 的权益确认并清掉 A 的意图。查询中的旧响应也没有身份或意图一致性检查。

**边界：**这是前端归属与提示错误，不代表服务端把 A 的余额授予 B。

### 5. P2：零额度时，回车绕过禁用按钮

[新建弹窗:43–50](file:///D:/Develop/黑客松/Gradus/src/components/home/new-task-input.tsx#L43) 的提交函数只判断输入非空；按钮检查零额度，但 [Enter 处理:123–127](file:///D:/Develop/黑客松/Gradus/src/components/home/new-task-input.tsx#L123) 直接调用提交函数。

[分析入口:15–21](file:///D:/Develop/黑客松/Gradus/src/components/home/use-analysis-panel.ts#L15) 先创建任务，再启动分析。因此在容量允许而 AI 次数耗尽时，回车仍可能留下无法生成的空计划并占用创建操作次数。

**验收要求：**点击与回车共用额度守卫；零额度下不得发出创建请求。此项为静态链路确认，未在生产制造空任务。

### 6. P2：缺失认知层级时，各视图仍不一致

构造 `bloomLevel=null, urgency=4`：公共模型返回 `known=false`；排期仍展示“L3 应用”，详情弹窗则回退“L1”。

- [公共模型:20–25](file:///D:/Develop/黑客松/Gradus/src/components/home/subtask-line-model.ts#L20)
- [排期行:41](file:///D:/Develop/黑客松/Gradus/src/components/home/timeline-gantt-row.tsx#L41)、[显示标签:89](file:///D:/Develop/黑客松/Gradus/src/components/home/timeline-gantt-row.tsx#L89)
- [详情弹窗:149](file:///D:/Develop/黑客松/Gradus/src/components/home/subtask-detail-modal.tsx#L149)

本轮用实际组件的服务端渲染复现了“未知层级仍输出 L3 应用”，详见内存复现结果。正常、有有效层级的数据不受这一特定问题影响。

### 7. P2：访客额度展示与实际发放资格不同

[余额汇总:69–75](file:///D:/Develop/黑客松/Gradus/src/lib/commerce/credits.ts#L69) 在试用耗尽时补算每日 1 次，没有判断访客身份；[实际发放:109–116](file:///D:/Develop/黑客松/Gradus/src/lib/commerce/credits.ts#L109) 则明确排除访客。

**影响：**试用耗尽的访客可能看到还有 1 次，实际生成却被拒绝。代码逻辑确认，本轮未消耗真实账号额度验证。

## 四、其他收尾项

1. **支付文案不一致。** 线上首页仍写“180 天内有效”；[购买页签:78](file:///D:/Develop/黑客松/Gradus/src/components/membership/watcha-purchase-tab.tsx#L78) 也作同样承诺。但[爱猹收实施说明:14](file:///D:/Develop/黑客松/Gradus/docs/plans/2026-10-14-payathon-implementation.md#L14) 明确禁止将旧支付宝直连的有效期套用于爱猹收。实际期限应重新对照平台商品配置，不能凭旧目录承诺。[二维码弹层:82](file:///D:/Develop/黑客松/Gradus/src/components/membership/watcha-pay-dialog.tsx#L82) 还写“付完会自动回到拾级”，与实际需要手动切回的路径冲突。
2. **发版文案未收口。** 首页徽章与页脚为 2.1.0，但[最近更新:13](file:///D:/Develop/黑客松/Gradus/src/components/landing/whats-new.tsx#L13) 仍是“0.2.0：口径对齐与配额透明”。已在线上读取到这一矛盾，见[首页证据](file:///D:/Develop/黑客松/Gradus/output/acceptance-20261129-landing.json)。
3. **色值门禁误把测试断言当组件用色。** [测试:14](file:///D:/Develop/黑客松/Gradus/src/components/ui/chromatic-tag.test.tsx#L14) 的 `not.toContain` 断言包含旧黄色字面量；[扫描器:39](file:///D:/Develop/黑客松/Gradus/scripts/color-audit.mjs#L39) 不排除测试文件，导致失败。不是页面真的用回旧黄色，应修正检查范围而非扩大违规基线掩盖。
4. **“聚焦 AI”不保证打开面板。** [回调:118–124](file:///D:/Develop/黑客松/Gradus/src/components/home/home-overlays.tsx#L118) 只选择任务；[面板:81–100](file:///D:/Develop/黑客松/Gradus/src/components/home/right-panel.tsx#L81) 的折叠/移动抽屉仅因运行中的分析自动展开，已有计划被聚焦时仍可能看不到内容。
5. **窄屏图例裁切风险待实测。** [详情甘特图:65–91](file:///D:/Develop/黑客松/Gradus/src/components/task/gantt-chart.tsx#L65) 六项图例单行排列。本轮无法取得有效移动视口，不能把静态风险写成已复现的裁切缺陷。

## 五、线上验证边界

已完成：

- 首页、今日、计划、天梯、排期路由的浏览器 DOM/无障碍树检查。
- 首页背景 `rgb(245, 242, 234)`，标题使用衬线字体栈。
- 观察到应用任务、通知、统计请求返回 200；已检查页面没有捕获到控制台 error/warn。
- 10 次包权益查询返回 200，页面显示已有 10 次；30 次包查询返回 200，页面保持待确认，[证据](file:///D:/Develop/黑客松/Gradus/output/acceptance-20261129-return-pack30.json)。未等待并验证完整超时过程。

未完成：

- Qoder 内置 Browser 提示 `NATIVE_BROWSER_VIEWPORT_UNAVAILABLE`，实际视口为 0×0。已请求打开面板，但本轮没有可见视口；**没有完成 1440px/390px 布局、点击流程、截图与视觉对等验收**，也没有换工具绕过这一限制。
- 新建、会员首点、扫码弹层、真实手机深链、详情交互、多账号切换、断网回滚没有完成本轮浏览器实操。
- 没有本轮真实付款、支付宝账单核对、爱猹收交易确认、新增权益、AI 消费一次、重复请求幂等与退款演练。
- 旧文档、历史截图及历史交易记录没有作为本轮“支付闭环通过”的证据。

## 六、建议的复验顺序

1. 先修支付成功误报、取消付款误报、待核对标记的账号归属与持续重试。
2. 修复手机按钮恢复/失败回退、零额度回车、未知层级与访客额度口径。
3. 收口有效期、自动回跳与版本文案，修复色值审计范围。
4. 打开可见浏览器，以桌面和手机视口覆盖四视图、弹窗及支付异常分支。
5. 由真实买家本人授权付款，再核对“账单 → 平台确认 → 新增权益 → 生成扣一次 → 重试不重复扣”。不得用已有余额或沙箱交易替代本轮真实交易证据。

**最终结论：新 UI 已形成主体，但仍有行为边界与验收缺口；Payathon 支付体验已改善，却尚未正确完成全部修复。建议完成上述问题后复验，而不是现在签署全部通过。**

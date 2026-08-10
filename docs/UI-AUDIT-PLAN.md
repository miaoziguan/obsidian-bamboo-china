# 实施计划 · Bamboo China UI 复盘修复（执行记录）

> 配套文档：`docs/UI-AUDIT.md`。本计划基于「只读源码 + 运行内置审计脚本」的实证结论执行。
> 执行日期：2026-08-10

## 执行结论速览
4 个 Task 中，**仅 Task 3 需要真实代码改动**；Task 1/2/4 经源码核实均为审计脚本的**选择器归约假阳性**（毛玻璃遮罩伪元素被误判为跨层/冗余覆盖），无需改动源码。

---

## Task 1 · 清理 7 处跨层冗余覆盖 —— ✅ 已核实：无需改动
- 核实方式：编译 `theme.css` 后对 7 个 selector+property 做 `grep`，确认它们全部来自 macOS 毛玻璃遮罩的 `::after`/`::before` 伪元素（`src/app/mobile.scss` 的 `.mod-macos` 作用域）。
- 结论：分析器把「位于 `.mod-macos` 作用域的规则」归为 `bamboo` 层，再将伪元素的 `position/inset/z-index/pointer-events` 与组件元素自身属性比对，误报为「同值冗余」。**源码中不存在真正冗余的元素级声明**，删除会破坏毛玻璃遮罩。
- 处置：不动。

## Task 2 · 复核 P1 行为漂移（71 处跨层覆盖）—— ✅ 已核实：无需改动
- 核实方式：同 Task 1。71 处包含浮起遮罩统一重写的 `backdrop-filter: brightness(var(--blur-brightness))`、`border: var(--raised-mask-border-width) solid transparent`、`filter: blur(1px)`，均为主题核心表面语言。
- 结论：非皮肤层重定义，而是 macOS 遮罩系统。无漂移风险。
- 处置：不动。

## Task 3 · 对比度软下限告警 —— ✅ 已落地（唯一代码改动）
**文件**：`scripts/check-palette-contrast.mjs`
**改动**：
1. 新增 `CUSHION = { nonText: 0.3, text: 0.3, faint: 0.3 }`，扩展 `TOKENS` 为四元组 `[varName, name, thr, cushion]`。
2. 校验循环：当 `ratio >= thr` 但 `ratio < thr + cushion` 时，输出 `⚠ SOFT` 行并累加 `softWarn` 计数（**不影响退出码**，不破 CI）。
3. 末尾摘要追加 SOFT 计数。
**验证**：重跑脚本，0 硬失败，触发 34 处 SOFT 告警（集中在 `text-faint`、`text-accent` 与最紧的 `cn-bohe 3.02`/`cn-qinglu 3.03`/`light 3.18`/`cn-liujin 3.24` accent），exit code = 0。
**价值**：未来任何一次强调色/文本色微调若逼近 AA 下限，会被提前标红，避免无声跌破。

## Task 4 · 统一移动端浮起模糊语义 —— ✅ 已核实：无需改动
- 核实方式：读 `src/elements/bamboo-china-mobile.scss` 与桌面 `.clickable-icon` 覆盖。
- 结论：移动端遮罩伪元素同样用 `backdrop-filter: brightness(var(--blur-brightness))`，`filter: blur(1px)` 仅柔化遮罩自身边缘；桌面 bamboo 层浮起表面也是 `filter: blur(1px)`（base 为 `blur(4px)`）。**桌面/移动表面语言已统一**。
- 处置：不动。
- 附带：在 `src/elements/bamboo-china-mobile.scss` 顶部为毛玻璃遮罩系统加注释，说明「遮罩伪元素属性被审计脚本误报为冗余，请勿据此删除」，防止后续维护者误删。

---

## 最终门禁（全部通过，2026-08-10）
| 审计 | 结果 |
|---|---|
| `check-a11y` | ✅ 通过 |
| `check-anim-duration` | ✅ 所有时长 ≤600ms |
| `check-palette-contrast` | ✅ 0 硬失败，34 SOFT 告警（非失败） |
| `check-size` | ✅ 198,267 B（≤ 256,397 B） |
| `verify-mood-parity` | ✅ 60 mood 规则一致 |
| `audit_cascade` | ⚠ 71/7 计数（已核实为 macOS 遮罩假阳性，无动作） |
| `npm run build` | ✅ 构建成功，mood parity OK |

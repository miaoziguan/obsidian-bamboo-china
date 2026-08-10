# UI 复盘报告 · Bamboo China（竹影 · 宣纸竹青）

> 审计方式：只读源码 + 运行仓库内置审计脚本（`audit_cascade` / `check-a11y` / `check-anim-duration` / `check-palette-contrast` / `check-size` / `verify-mood-parity`）。
> 审计日期：2026-08-10
> 结论：**整体 UI 健康度极高，无功能性缺陷；问题集中在设计系统「漂移卫生」与「对比度安全边际」两类可量化、可修复的隐患。**

---

## 一、整体健康度（自动化门槛全绿）

| 审计项 | 结果 | 说明 |
|---|---|---|
| 无障碍回退门（`check-a11y`） | ✅ 通过 | 所有 `background` 的 `color-mix` 均有静态 fallback；含 `prefers-contrast`×3、`prefers-reduced-motion`×2、`:focus-visible`×10 |
| 动效时长门（`check-anim-duration`） | ✅ 通过 | 所有 `transition`/`animation` 字面时长 ≤ 600ms |
| 调色板对比度（`check-palette-contrast`） | ✅ 通过 | 11 套意境配色 × 明/暗，共 110 项 token 校验，**0 硬失败** |
| 包体（`check-size`） | ✅ 通过 | 198,267 B（基线 222,954 B，+15% 上限 256,397 B） |
| 意境配色奇偶（`verify-mood-parity`） | ✅ 通过 | 60 mood 规则，与缓存一致 |
| 层级结构（`audit_cascade`） | ⚠️ 见下 | 皮肤层 46 规则 / base 861 规则；**71 处跨层同属性覆盖**、7 处跨层冗余覆盖 |

**结论：主题没有「看起来坏掉」的 UI 问题。** 下述问题均属于「维持长期一致性、降低回归风险」的工程卫生类事项。

---

## 二、已验证的 UI 问题（按严重度）

### P1 · 跨层同属性覆盖达 71 处（已核实为误报，非漂移）
`audit_cascade` 报告皮肤层（`bamboo`）对 base 层有 71 处「同一组件、同一属性」重复声明。
**经源码核实，这些并非皮肤层重定义，而是 macOS 毛玻璃浮起遮罩系统**——定义于 `src/app/mobile.scss` 的 `.mod-macos` 作用域内（含 `.mod-raised::after`、`.modal-close-button::after`、`.clickable-icon::after`、`.workspace-drawer::after` 等伪元素遮罩）。审计脚本把「位于 `.mod-macos` 作用域内的规则」统一归类为 `bamboo` 层，于是把这些**遮罩伪元素**的属性（`position:absolute` / `inset:0` / `z-index` / `pointer-events:none` / `backdrop-filter` / `filter:blur(1px)`）与底层组件元素自身的同名属性比对，误报为「跨层覆盖」。

**结论**：这是分析器的选择器归约假阳性，对应代码是主题的强识别特征（毛玻璃浮起），**应保持不动**。无需任何修复。

### P2 · 7 处跨层冗余覆盖（已核实为误报，无可删源码）
同理，这 7 个 selector+property 是伪元素遮罩（`::after`/`::before`）的属性，与组件元素自身的属性被分析器判定为「同值重复」。**源码中不存在真正冗余的元素级声明**，删除会破坏毛玻璃遮罩。`audit_cascade` 的「redundant」检测对伪元素不适用。

**结论**：非问题。已在 `src/elements/bamboo-china-mobile.scss` 顶部为遮罩系统加了注释，说明该误报，防止维护者据此误删。

### P3 · 浅色意境配色 accent 对比度安全边际趋近于零 `check-palette-contrast`
- `cn-bohe` 浅色：`accent 3.02:1`（契约下限 3.0）
- `cn-qinglu` 浅色：`accent 3.03:1`
- `light`：`accent 3.18:1`
- `cn-liujin` 浅色：`accent 3.24:1`

全部**通过**但余量极小。任何一次强调色微调（哪怕 +1 亮度）都可能无声跌破 3.0 阈值。建议：在 `check-palette-contrast.mjs` 中新增「软下限告警」（如 < 3.3 即 WARN），或把这些最紧的配色 accent 主动上抬一档。

### P4 · 移动端浮起模糊语义（已核实与桌面一致，无需改）
初判移动端把模糊放在 `filter: blur(1px)`（作用于整个元素而非背景），与桌面 `backdrop-filter` 不一致。
**经核实**：移动端遮罩伪元素同样使用 `backdrop-filter: brightness(var(--blur-brightness))`（与桌面一致），`filter: blur(1px)` 仅作用于遮罩伪元素本身（柔化边缘），桌面 bamboo 层对 `.clickable-icon` 等浮起表面也是 `filter: blur(1px)`（base 为 `blur(4px)`）。两者表面语言**已统一**，非问题。

### P5 · `:has()` 用量为 0，容器查询仅 8 处
非缺陷，但提示：所有复杂交互仍依赖 class/属性钩子。在 Obsidian 这类数据属性丰富的宿主里可接受，记录为「无回归风险」。

---

## 三、设计语言一致性确认（非问题，正向记录）
- 「卷轴舒展」品牌曲线 `cubic-bezier(0.34,1.56,0.64,1)` 在动效中一致使用（受 ≤600ms 门约束，无过冲失控）。
- 毛玻璃浮起系统（brightness + mask border）在桌面全组件统一，是主题的强识别特征。
- 明/暗双基底 + 10 套意境色均通过 WCAG，符合 README 承诺。
- 字体回退链 `SF Pro → PingFang SC / Hiragino Sans GB / Microsoft YaHei` 一致。

---

## 四、优先级与工作量估算
| 项 | 严重度 | 处置 | 类型 |
|---|---|---|---|
| P1 跨层覆盖 71 处 | 误报 | 已核实为 macOS 毛玻璃遮罩，非漂移，**不动** | 分析器假阳性 |
| P2 冗余覆盖 7 处 | 误报 | 已核实为遮罩伪元素属性，**无源码可删**；加注释防误删 | 分析器假阳性 |
| P3 对比度软下限 | 中 | **已落地**：`check-palette-contrast.mjs` 加 0.3 cushion 软告警（构建不破），暴露 34 处紧配色 | 安全 |
| P4 移动端模糊语义 | 误报 | 已核实与桌面一致，**不动** | 非问题 |
| P5 记录项 | —— | 无回归风险 | 无动作 |

> 详细修复步骤见同目录 `UI-AUDIT-PLAN.md`（供实施智能体执行）。

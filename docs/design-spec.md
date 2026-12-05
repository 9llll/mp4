# 视觉设计规范 · 竖屏视频站 v2

> 面向实现的设计契约。所有色值 / 尺寸 / 时长均为**最终落值**，前端直接照抄，不需要再"凭感觉调"。
> 上游：[`requirements.md`](./requirements.md)。本文不重复需求逻辑，只定义"长什么样"。

---

## 1. 设计原则（4 条，作为取舍依据）

1. **两种模式两套皮肤，不做折中。**
   目录页是"资料库"：浅底、大留白、白卡片、细边框、无阴影堆叠，信息密度对齐 B 站网页版（一屏 8 张卡，标题两行封顶）。
   刷流层是"播放器"：纯黑、无边框、按钮浮在画面上。**禁止把目录页的浅色卡片样式带进刷流层，反之亦然。**

2. **1px 边框代替阴影。**
   浅色目录页所有卡片/输入框的"层次"由 `1px var(--border)` + 白底提供，阴影只用于粘性导航（`--sh-nav`）和卡片 hover 抬升（`--sh-3`）。深色主题同理，靠 `#171c24` 卡 vs `#0f1319` 底的明度差（ΔL≈4%）分层，不加发光。

3. **主色只出现在"可点"和"选中"上。**
   `#1677ff`（`--brand`）只用于：输入框 focus 环、分类标签激活态、缩略图观看进度条、刷流【刷】按钮、rail 数字 1。**白字填充按钮一律用 `--s-brand-btn` `#0f6ae8`**（`#1677ff` + 白字只有 4.11:1）。**禁止**把 `--brand` 用作大面积背景、渐变、区块底色。

4. **刷流层的按钮永远是"黑玻璃 + 白 + 一个红点"。**
   全局只有一个强调色 `#ff2d55`（收藏红），且只在"已收藏"时出现。循环/复制/音量按钮默认态一律白灰，靠图标形状区分，不做彩色图标。

---

## 2. 设计 Token

### 2.1 可粘贴代码

```css
/* ============ 全局尺度（两套主题共用） ============ */
:root{
  /* 间距刻度：4 / 8 / 12 / 16 / 22 / 28 + 两档大区块 */
  --sp-1: 4px;
  --sp-2: 8px;
  --sp-3: 12px;
  --sp-4: 16px;
  --sp-5: 22px;
  --sp-6: 28px;
  --sp-7: 40px;
  --sp-8: 56px;

  /* 圆角 */
  --r-xs: 6px;    /* 时长角标、时间提示 */
  --r-sm: 8px;    /* 封面内圆角、小按钮、折叠按钮 */
  --r-md: 10px;   /* 收藏小按钮、清空按钮命中区 */
  --r-lg: 12px;   /* 视频卡片、搜索建议面板 */
  --r-xl: 16px;   /* 最近观看卡、空状态容器 */
  --r-full: 999px;/* 胶囊、圆形按钮 */

  /* 字号阶梯 */
  --fs-11: 11px;   /* 时长角标、刷流按钮文字标签 */
  --fs-12: 12px;   /* 文件大小、数量、胶囊分类、badge */
  --fs-125: 12.5px;/* 卡片标题（移动端）、辅助说明 */
  --fs-13: 13px;   /* 卡片标题（桌面）、按钮文字、输入框 */
  --fs-14: 14px;   /* 正文、刷流底部信息 */
  --fs-15: 15px;   /* 区块标题、刷流视频标题 */
  --fs-20: 20px;   /* 站点名、桌面刷流大标题 */

  /* 行高 */
  --lh-11: 16px;
  --lh-12: 18px;
  --lh-125: 18px;
  --lh-13: 20px;
  --lh-14: 22px;
  --lh-15: 24px;
  --lh-20: 28px;

  /* 字重 */
  --fw-r: 400;
  --fw-m: 500;
  --fw-sb: 600;
  --fw-b: 700;

  /* 字体栈（零 CDN，系统字体） */
  --font-sans: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC",
               "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans CJK SC", sans-serif;
  --font-num: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; /* 仅计时数字 */

  /* 过渡 */
  --dur-1: 120ms; /* 颜色、opacity 即时反馈 */
  --dur-2: 180ms; /* 按钮位移、边框、阴影 */
  --dur-3: 260ms; /* 折叠、面板、遮罩 */
  --dur-4: 420ms; /* 卡片封面放大、切条淡入淡出 */
  --ease-out: cubic-bezier(.22,.61,.36,1);
  --ease-in-out: cubic-bezier(.4,0,.2,1);
  --ease-pop: cubic-bezier(.2,1.3,.4,1); /* 收藏点按回弹 */

  /* 层级 */
  --z-chips: 90;
  --z-nav: 100;
  --z-stream: 900;
  --z-toast: 950;

  /* 布局 */
  --nav-h: 60px;
  --container: 1240px;
  --gutter: 28px;
  --stage-gutter: 24px;   /* 刷流层上下留白 */
}

/* ============ 浅色目录（默认） ============ */
:root,
[data-theme="light"]{
  color-scheme: light;

  /* 品牌 */
  --brand: #1677ff;
  --brand-hover: #4096ff;
  --brand-active: #0958d9;
  --brand-ink: #0958d9;              /* 白底上的品牌色文字，6.2:1 */
  --brand-soft: #e8f1ff;
  --brand-soft-2: #d6e8ff;
  --brand-soft-border: #b9d6ff;
  --brand-ring: rgba(22,119,255,.28);
  --text-on-brand: #ffffff;

  /* 白字填充按钮专用（≥4.5:1）——全站唯一一套"白字压色"填充：
     导航【刷视频】、错误卡「重试」等所有"蓝底白字"的填充按钮都用这一组，
     注意：结束条的主按钮「重播」是**白底黑字**（#ffffff + #0f1319），不走此 token；
     禁止在 --brand 填充上放白字（#1677ff + #fff 只有 4.11:1，见 §13 第 13 条）。
     深色主题不覆盖这三个值：白字压色的对比度与底色主题无关，全站保持同一枚按钮色。 */
  --s-brand-btn: #0f6ae8;        /* 白字 4.94:1 */
  --s-brand-btn-hover: #1a72ea;  /* 白字 4.53:1（比底色更亮但仍在 AA 内） */
  --s-brand-btn-active: #0958d9; /* 白字 6.16:1 */

  /* 中性 / 文字（括号内为 /#ffffff 对比度） */
  --bg: #f4f7fc;
  --bg-nav: rgba(255,255,255,.84);
  --surface: #ffffff;
  --surface-2: #f7faff;
  --surface-hover: #f2f6fd;
  --surface-sunken: #eef3fa;
  --border: #e3ebf6;
  --border-strong: #cbdaf0;
  --text-1: #0e1726;  /* 17.6:1  标题 */
  --text-2: #4a5a70;  /* 7.1:1   次要正文 */
  --text-3: #63748a;  /* 4.8:1   元信息 */
  --text-4: #97a5b8;  /* 2.6:1   仅占位/禁用/纯装饰，不得承载必读信息 */

  /* 功能色 */
  --fav: #ff2d55;
  --fav-soft: #ffe8ee;
  --ok: #12b76a;
  --warn: #f79009;
  --err: #e5484d;
  --ok-soft: #e7f8f0;
  --err-soft: #fdecec;

  /* 骨架屏 */
  --sk-base: #e8effa;
  --sk-hi: #f5f9ff;

  /* 阴影 */
  --sh-1: 0 1px 2px rgba(16,30,54,.06);
  --sh-2: 0 2px 8px rgba(16,30,54,.08);
  --sh-3: 0 8px 22px rgba(16,30,54,.10);
  --sh-nav: 0 1px 0 var(--border), 0 6px 16px rgba(16,30,54,.04);

  --focus: #1677ff;
}

/* ============ 深色目录 ============ */
[data-theme="dark"]{
  color-scheme: dark;

  --brand: #4d9bff;
  --brand-hover: #74b0ff;
  --brand-active: #1677ff;
  --brand-ink: #7fb8ff;              /* 6.7:1 on #0f1319 */
  --brand-soft: rgba(22,119,255,.18);
  --brand-soft-2: rgba(22,119,255,.28);
  --brand-soft-border: rgba(77,155,255,.42);
  --brand-ring: rgba(77,155,255,.34);
  --text-on-brand: #ffffff;

  --bg: #0f1319;
  --bg-nav: rgba(15,19,25,.82);
  --surface: #171c24;
  --surface-2: #1b212b;
  --surface-hover: #1e2530;
  --surface-sunken: #141922;
  --border: #232b37;
  --border-strong: #33404f;
  --text-1: #e6edf7;  /* 15.4:1 */
  --text-2: #a7b4c6;  /* 8.6:1  */
  --text-3: #7d8b9e;  /* 5.2:1  */
  --text-4: #5c6879;  /* 3.1:1  仅占位/禁用 */

  --fav: #ff4d6d;
  --fav-soft: rgba(255,45,85,.16);
  --ok: #3ddc97;
  --warn: #ffab3d;
  --err: #ff6b6f;
  --ok-soft: rgba(18,183,106,.16);
  --err-soft: rgba(229,72,77,.16);

  --sk-base: #1b212b;
  --sk-hi: #232b36;

  --sh-1: 0 1px 2px rgba(0,0,0,.40);
  --sh-2: 0 2px 10px rgba(0,0,0,.45);
  --sh-3: 0 8px 24px rgba(0,0,0,.52);
  --sh-nav: 0 1px 0 var(--border), 0 6px 16px rgba(0,0,0,.30);

  --focus: #4d9bff;
}

/* ============ 刷流层（固定深色，不随主题） ============ */
.stream{
  --s-bg: #000000;

  /* 玻璃按钮底：压在「纯白素材」上时，白色图标对比度 = 3.47:1（达 3:1 图形要求）
     .34 时只有 2.33:1，不合格，故取 .46 */
  --s-glass: rgba(0,0,0,.46);
  --s-glass-border: rgba(255,255,255,.10);

  /* hover/active 用「叠加暗色 veil」，不能替换底色、也不能叠白色：
     · 替换底色（background: rgba(255,255,255,.18)）→ 白底素材上按钮整个消失
     · 叠白色 veil → 白底素材底色 #8A8A8A→#9F9F9F，图标对比度掉到 2.65:1（比默认态更差）
     · 叠暗色 veil → 黑底 #000 无变化（反馈由 border + scale 承担），白底 #8A8A8A→#767676 升到 4.52:1 */
  --s-glass-veil: rgba(0,0,0,.14);
  --s-glass-veil-active: rgba(0,0,0,.24);

  /* 11px 文字标签的胶囊底：压纯白素材后对比度 = 5.32:1 */
  --s-glass-label: rgba(0,0,0,.58);

  --s-text-1: #ffffff;
  --s-text-2: rgba(255,255,255,.80);
  --s-text-3: rgba(255,255,255,.60);
  --s-fav: #ff2d55;
  --s-ok: #30d158;
  --s-track: rgba(255,255,255,.26);
  --s-buffer: rgba(255,255,255,.42);
  --s-fill: #ffffff;
  --s-shadow-btn: 0 2px 10px rgba(0,0,0,.45);
  --s-shadow-card: 0 12px 32px rgba(0,0,0,.55);
  --s-text-shadow: 0 1px 3px rgba(0,0,0,.55);
  --s-card-bg: rgba(0,0,0,.72);
  --s-card-border: rgba(255,255,255,.12);
}

/* ============ 响应式尺度切换 ============ */
@media (max-width:1199px){
  :root{ --gutter: 22px; }
}
@media (max-width:939px){
  :root{ --nav-h: 56px; --gutter: 16px; }
}
@media (min-width:940px){
  :root{ --stage-gutter: 48px; }
}
```

### 2.2 Token 速查

| 类别 | Token | 浅色 | 深色 | 刷流 |
|---|---|---|---|---|
| 页面底 | `--bg` | `#f4f7fc` | `#0f1319` | `#000000` |
| 卡片底 | `--surface` | `#ffffff` | `#171c24` | — |
| 次级底 | `--surface-2` | `#f7faff` | `#1b212b` | — |
| 悬浮态 | `--surface-hover` | `#f2f6fd` | `#1e2530` | 底色上叠 `rgba(255,255,255,.18)` veil |
| 占位底 | `--surface-sunken` | `#eef3fa` | `#141922` | — |
| 边框 | `--border` | `#e3ebf6` | `#232b37` | `rgba(255,255,255,.10)` |
| 玻璃按钮底 | `--s-glass` | — | — | `rgba(0,0,0,.46)` |
| 玻璃标签底 | `--s-glass-label` | — | — | `rgba(0,0,0,.58)` |
| 浮层卡片底 | `--s-card-bg` | — | — | `rgba(0,0,0,.72)` |
| 主色 | `--brand` | `#1677ff` | `#4d9bff` | — |
| 主色文字 | `--brand-ink` | `#0958d9` | `#7fb8ff` | — |
| 主色淡底 | `--brand-soft` | `#e8f1ff` | `rgba(22,119,255,.18)` | — |
| 收藏红 | `--fav` | `#ff2d55` | `#ff4d6d` | `#ff2d55` |
| 正文 | `--text-1` | `#0e1726` | `#e6edf7` | `#ffffff` |

---

## 3. 排版与栅格

### 3.1 字号使用表（只允许这 8 个值）

| Token | px | 行高 | 字重 | 用途（唯一） |
|---|---|---|---|---|
| `--fs-11` | 11 | 16 | 500 | 时长角标、刷流右侧按钮文字标签、队列位置 |
| `--fs-12` | 12 | 18 | 400/500 | 文件大小、分类数量、胶囊分类、收藏 badge、"收起/展开" |
| `--fs-125` | 12.5 | 18 | 500 | 移动端卡片标题、辅助说明 |
| `--fs-13` | 13 | 20 | 400/600 | 桌面卡片标题（500）、按钮文字（600）、输入框、标签胶囊 |
| `--fs-14` | 14 | 22 | 400/600 | 正文、刷流底部标题（移动端）、空状态说明 |
| `--fs-15` | 15 | 24 | 600 | 分类区块标题、最近观看标题、刷流标题（桌面） |
| `--fs-20` | 20 | 28 | 700 | 站点名 |
| 数字 | — | — | 500 | 所有数字（时长/大小/计数/进度）必须 `font-variant-numeric: tabular-nums;` |

**禁止**：14.5px、16px、18px 等表外字号；字重 300；`letter-spacing` 绝对值 > 0.5px（站点名可 `-0.2px`）。

### 3.2 间距使用规则

- 内容组件内部：`--sp-1` / `--sp-2` / `--sp-3`
- 组件之间：`--sp-4` / `--sp-5`
- 区块之间（最近观看 → 标签 → 分类区块）：`--sp-6`（28px）
- 页面首尾：`--gutter`（28 / 22 / 16）

**禁止**出现 `13px`、`18px`、`20px`、`24px` 等非刻度边距（`1px` 边框、`3px` 进度条、图标尺寸除外）。

---

## 4. 目录页布局

### 4.1 容器与断点

```css
.container{
  width: 100%;
  max-width: var(--container);
  margin-inline: auto;
  padding-left: max(var(--gutter), env(safe-area-inset-left));
  padding-right: max(var(--gutter), env(safe-area-inset-right));
}
```

| 断点 | 视口 | 栅格列数 | 列间距 | 卡片最小宽 | 页面 gutter | 导航高 | 备注 |
|---|---|---|---|---|---|---|---|
| XL | ≥1200px | **4** | 22px | 272px | 28px | 60px | 4 列定宽拉伸，`repeat(4,minmax(0,1fr))` |
| L | 940–1199px | **3** | 22px | 268px | 22px | 60px | 同上 3 列 |
| M | 640–939px | **2** | 16px | 280px | 22px | 60px | 平板 / 横屏手机 |
| S | 360–639px | **2** | 12px | 158px（375 视口实测） | 16px | 56px | 竖屏手机 |
| XS | <360px | **1** | 12px | — | 16px | 56px | 兜底，避免 138px 以下卡片 |

```css
.grid{ display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:var(--sp-5); }
@media (max-width:1199px){ .grid{ grid-template-columns:repeat(3,minmax(0,1fr)); } }
@media (max-width:939px){  .grid{ grid-template-columns:repeat(2,minmax(0,1fr)); gap:var(--sp-4); } }
@media (max-width:639px){  .grid{ gap:var(--sp-3); } }
@media (max-width:359px){  .grid{ grid-template-columns:1fr; } }
```

> 用显式列数而非 `auto-fill/minmax`，保证"1440 视口 = 4 列"可复现，不随滚动条宽度抖动。

### 4.2 导航（粘性）

```css
.nav{
  position: sticky; top: 0; z-index: var(--z-nav);
  height: var(--nav-h);
  background: var(--bg-nav);
  backdrop-filter: blur(14px) saturate(1.6);
  -webkit-backdrop-filter: blur(14px) saturate(1.6);
  box-shadow: var(--sh-nav);
  display: flex; align-items: center; gap: var(--sp-3);
  padding-left: max(var(--gutter), env(safe-area-inset-left));
  padding-right: max(var(--gutter), env(safe-area-inset-right));
}
```

- **滚动行为**：始终 `sticky`，不隐藏不位移。滚动 > 8px 时加 `.is-scrolled`，仅把 `--sh-nav` 换成 `--sh-2`（不加高度、不加色带）。
- **锚点定位补偿**：`html{ scroll-behavior:smooth; scroll-padding-top: calc(var(--nav-h) + var(--sp-2)); }`，保证分类快捷标签跳转后标题不被导航遮住。
- 结构顺序（左 → 右）：品牌标记 24×24 → 站点名 → 弹性空隙 → 搜索框（`max-width:340px`，`flex:1`，`min-width:0`）→ 收藏入口 → 【刷视频】主按钮 → 主题切换。
- `<640px`：**站点名 `display:none`**（只留品牌标记），搜索框 `flex:1` 且 `min-width:0`，【刷视频】退化为 36×36 方形图标按钮（`--r-full`，仅图标、无文字、`aria-label` 保留），收藏入口只留 ❤ + badge。

### 4.3 目录页线框图（桌面 ≥1200）

> 盒宽为 ASCII 示意（1 字符 ≈ 1 单位），`+---+` 内的真实像素值见各节标注。

```
|  +-- nav (h 60, sticky, blur 14, z-100) -------------------------------------
|  | [*] 笑一笑视频库    [ 搜索视频或分类 .......... x ]   +12   [ ^v 刷视频 ]  (o)
|  +---------------------------------------------------------------------------
|  |
|  |  最近观看                                                          15/600
|  |
|  |  +--------+  +--------+  +--------+  +--------+  +--------+  +---
|  |  |        |  |        |  |        |  |        |  |        |  |   卡 208 x 117
|  |  |  16:9  |  |        |  |        |  |        |  |        |  |   gap 12 / 横滑
|  |  |==#     |  |        |  |        |  |        |  |        |  |   两端 28 渐隐
|  |  +--------+  +--------+  +--------+  +--------+  +--------+  +---
|  |    标题       标题       标题       标题       标题             12.5/500 单行
|  |                                                                  ↑ sp-6 = 28
|  |  ( 全部 42 ) ( 搞笑日常 12 ^v ) ( 影视剪辑 8 ^v ) ( 生活 9 ^v ) ( 收藏 3 )
|  |                                                                  chips h32 / 横滑
|  |                                                                  ↑ sp-6 = 28
|  |  搞笑日常  12                                          上 收起    区块头 h24
|  |  +-------------+  +-------------+  +-------------+  +-------------+
|  |  |             |  |             |  |             |  |             |
|  |  |  16:9 cover |  |             |  |             |  |             |   卡 279 宽
|  |  | [^v]    [+]-|  |             |  |             |  |             |   cover 279x157
|  |  | 0:42   [###]|  |             |  |             |  |             |   r12 / 1px border
|  |  +-------------+  +-------------+  +-------------+  +-------------+
|  |   标题两行截断…     标题…             标题…             标题…         13/20 x2 (min-h 40)
|  |   5.0 MB                                                           12/18 --text-3
|  |  <---- gap 22 ----><---- gap 22 ----><---- gap 22 ---->
|  |  +-------------+  +-------------+  +-------------+  +-------------+  下一行卡
|  |
|  +-- gutter 28 --------------------------------------------------------------
```

图例：`[*]` 品牌标记 24px · `+12` 收藏心 + badge · `[ ^v 刷视频 ]` 主按钮 · `(o)` 主题切换 · `[^v]` 卡片【刷】26px · `[+]-` 收藏按钮 28px · `[###]` 底部 3px 进度条 · `[ 搜索 … x ]` 搜索框含清空。

### 4.4 目录页线框图（手机 375×812）

```
|  +-- nav (h 56, sticky) ------------------------------
|  | [*]  [ 搜索… ..... x ]    +12    [^v]    (o)
|  +-----------------------------------------------------
|  |
|  |  最近观看                                     15/600
|  |
|  |  +------+  +------+  +--
|  |  |      |  |      |  |        卡 160 x 90
|  |  |==#   |  |      |  |        gap 12 / 渐隐 16
|  |  +------+  +------+  +--
|  |   标题       标题              12.5/18 单行
|  |                                 ↑ sp-6 = 28
|  |  (全部42) (搞笑12 ^v) (影视8 ^v) ...
|  |                                 chips h32 / 横滑
|  |                                 ↑ sp-6 = 28
|  |  搞笑日常 12              上 收起
|  |  +--------+  +--------+
|  |  |        |  |        |
|  |  |[^v] [+]-|  |        |       卡 165.5 宽 / cover 165 x 93
|  |  | 0:42   |  |        |
|  |  +--------+  +--------+
|  |   标题两行     标题两行          12.5/18 x2 = 36
|  |   截断…        截断…
|  |   5.0 MB      5.0 MB           11/16 --text-3
|  |  <-- 12 -->  <-- 12 -->
|  |  +--------+  +--------+         下一行
|  +-- gutter 16 ---------------------------------------
   卡宽 = (375 - 16x2 - 12) / 2 = 165.5
   cover 高 = 165.5 x 9/16 = 93.1 -> 实测 93px
```

> `<640px` 导航里站点名隐藏（只留 `[*]`），【刷视频】退化为 36×36 圆形图标按钮。


### 4.5 安全区

| 场景 | 处理 |
|---|---|
| 刘海 / 竖屏 | 导航与页面用 `padding-left/right: max(gutter, env(safe-area-inset-left/right))` |
| 底部 Home 条 | `body{ padding-bottom: calc(var(--sp-6) + env(safe-area-inset-bottom)); }` |
| 刷流层 | 外层容器 `padding-top: env(safe-area-inset-top)`（仅在其内部计算 `--stage-gutter`），返回按钮 `top: calc(8px + env(safe-area-inset-top))`，底部信息栏 `padding-bottom: calc(16px + env(safe-area-inset-bottom))` |
| 横屏手机（高度 < 480） | 刷流层 `--stage-gutter: 8px`，右侧 rail 图标降到 22px、按钮 40px，底部标题只留 1 行 |

---

## 5. 导航组件视觉规范

### 5.1 搜索引擎输入框

| 项 | 值 |
|---|---|
| 尺寸 | 高 36px，`border-radius: var(--r-full)`，`padding: 0 var(--sp-3) 0 var(--sp-4)` |
| 默认 | `background: var(--surface-2)`；`border: 1px solid var(--border)`；占位符 `--text-4` / `--fs-13` |
| 悬停 | `border-color: var(--border-strong)`；图标 `--text-3 → --text-2` |
| 聚焦 | `background: var(--surface)`；`border-color: var(--brand)`；`box-shadow: 0 0 0 3px var(--brand-ring)`；`outline: none` |
| 有值 | 右侧出现清空按钮 18×18（`--r-full`，图标 12px `--text-3`），hover 底色 `--surface-hover`、图标 `--text-1` |
| 禁用 | `opacity: .5`，`cursor: not-allowed` |
| 错误 | 不使用（输入即过滤，无校验错误） |
| 左图标 | search 16px，`--text-3`，与文本间距 8px |
| 移动端 | 高 34px，字号 12.5px，隐藏左图标（省宽度） |

### 5.2 收藏入口（导航）

- 结构：`❤`(18px) + badge。默认图标 `--text-2`，文本 `--fs-13/500`。
- badge：`min-width:18px; height:18px; padding:0 5px; border-radius:var(--r-full);` `background: var(--brand-soft); color: var(--brand-ink); font: 600 12px/18px;` `font-variant-numeric: tabular-nums;`
- 数量为 0 时 badge `display:none`（不留空位）。
- 激活（收藏视图）：图标实心 `--fav`，文字 `--text-1`，badge 底色 `--fav-soft`、文字 `--fav`。
- 命中区高度 36px，内边距 `0 var(--sp-2)`，圆角 `--r-sm`，hover 底 `--surface-hover`。

### 5.3 【刷视频】主按钮

| 状态 | 值 |
|---|---|
| 默认 | `height:36px; padding:0 14px; border-radius:var(--r-full); background:var(--s-brand-btn); color:#fff; font:600 13px/36px;` 图标 swipe 16px stroke 2 `#fff`，`gap:6px`；`box-shadow: 0 2px 6px rgba(15,106,232,.24)`。**白字 4.94:1** |
| 悬停 | `background: var(--s-brand-btn-hover)`（白字 4.53:1）；`box-shadow: 0 4px 12px rgba(15,106,232,.30)`；`transform: translateY(-1px)`，`--dur-2 --ease-out`。**不要用 `--brand-hover` `#4096ff`：白字会掉到 3.5:1** |
| 按下 | `background: var(--s-brand-btn-active)`（白字 6.16:1）；`transform: translateY(0)`；阴影回落 |
| 禁用 | `background: var(--surface-hover); color: var(--text-4); box-shadow:none;` 无 hover 位移 |
| 聚焦 | `box-shadow: 0 0 0 3px var(--brand-ring)` |
| 移动端 | 36×36 圆形，仅图标，`padding:0`，文字用 `.sr-only` 保留 |

### 5.4 主题切换按钮

- 32×32（移动端 36×36），`--r-full`，图标 18px。
- 默认 `color: var(--text-2)`，透明底。
- 悬停 `background: var(--surface-hover); color: var(--text-1)`。
- 切换动画：图标 `opacity 0 → 1` + `rotate(-30deg → 0)`，`--dur-3 --ease-out`。**不做整页过渡**（避免移动端闪烁）。

### 5.5 折叠按钮（分类区块头）

- 高 32px，`padding: 0 var(--sp-2) 0 var(--sp-1)`，`--r-sm`，透明底。
- 内容：文字 12px `--text-3`（"收起" / "展开"）+ chevron 16px `--text-3`，`gap: 4px`。
- 折叠态 chevron `transform: rotate(-90deg)`，`--dur-3 --ease-in-out`。
- 悬停：底 `--surface-hover`，文字与图标 `--text-1`。
- 命中区必须 ≥ 44×44（用 `::after` 扩展，不改变视觉尺寸）。

---

## 6. 最近观看横向条

| 项 | 值 |
|---|---|
| 整块高度 | 桌面 **148px**（卡 143 + 5 余量防裁切）；移动 **120px** |
| 区块标题 | `--fs-15/600 --text-1`，`margin-bottom: var(--sp-3)` |
| 卡片宽 | 桌面 **208px**；平板 184px；移动 **160px** |
| 卡片间距 | `--sp-3`（12px） |
| 封面 | `aspect-ratio:16/9`，`border-radius: var(--r-xl)`(16px)，`background: var(--surface-sunken)` |
| 封面阴影 | `--sh-1`；hover `--sh-2` + `translateY(-2px)` |
| 标题 | 单行截断，`--fs-125/500`，`--lh-125`，`margin-top: var(--sp-2)`，`--text-1` |
| 进度条 | 封面底部 3px（同视频卡片规则），仅当 `vh.pos.<id>` > 0 时渲染 |
| 时长角标 | **右下 6/6**（最近观看条内没有【刷】按钮，时长回到右下；视频卡片里时长在左下，见 §8.2） |
| 空状态 | `vh.recent` 为空 → 整块 `display:none`（不占位、不留标题） |

```css
.recent-track{
  display: flex; gap: var(--sp-3); overflow-x: auto; overflow-y: hidden;
  scroll-snap-type: x proximity;
  scroll-padding-inline: max(var(--gutter), env(safe-area-inset-left));
  scrollbar-width: none;           /* Firefox */
  -ms-overflow-style: none;
  padding-bottom: var(--sp-1);     /* 给 hover 阴影留 4px，避免被裁 */
}
.recent-track::-webkit-scrollbar{ display:none; height:0; }

/* 卡外层是 <button>，内层只能用 <span>；inline 元素上 aspect-ratio 不生效，
   必须显式 display:block，否则封面会塌成竖长条、标题被挤掉（实测 208×370） */
.recent-card{
  flex: 0 0 208px; scroll-snap-align: start;
  display: block;                 /* button 复位 */
  padding: 0; border: 0; background: none;   /* 清掉 UA 的 button 样式 */
  text-align: left; font: inherit; text-decoration: none;
  color: inherit; cursor: pointer;
}
.recent-cover{
  display: block;                 /* ← 必需：否则 aspect-ratio 无效 */
  aspect-ratio: 16 / 9;
  border-radius: var(--r-xl);
  overflow: hidden;
  background: var(--surface-sunken);
  box-shadow: var(--sh-1);
  transition: box-shadow var(--dur-2) var(--ease-out),
              transform var(--dur-2) var(--ease-out);
}
.recent-card:hover .recent-cover{ box-shadow: var(--sh-2); transform: translateY(-2px); }
.recent-cover > img{ display:block; width:100%; height:100%; object-fit:cover; }
.recent-name{
  display: block;                 /* ← 必需：否则 margin-top 与截断在 inline 下异常 */
  margin-top: var(--sp-2);
  font: 500 var(--fs-125)/var(--lh-125) var(--font-sans);
  color: var(--text-1);
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}

/* 两端渐隐遮罩：伪元素，不拦截点击 */
.recent{ position: relative; }
.recent::before, .recent::after{
  content:""; position:absolute; top:0; bottom:0; width:28px;
  pointer-events:none; z-index:1;
  transition: opacity var(--dur-2) var(--ease-out);
}
.recent::before{ left:0;  background: linear-gradient(90deg, var(--bg), transparent); }
.recent::after { right:0; background: linear-gradient(270deg, var(--bg), transparent); }
.recent.is-start::before{ opacity:0; }   /* 已在最左，隐藏左遮罩 */
.recent.is-end::after{ opacity:0; }      /* 已在最右，隐藏右遮罩 */
```

- 移动端渐隐宽度降到 **16px**（`@media (max-width:639px)`）。
- 遮罩渐变必须用 `var(--bg)`，切深色主题自动跟随。

---

## 7. 分类快捷标签（chips）

| 项 | 值 |
|---|---|
| 行高（容器） | **32px**，`overflow-x:auto`，隐藏滚动条（同上写法） |
| 间距 | `gap: var(--sp-2)`（8px） |
| 胶囊 | `height:32px; padding:0 var(--sp-3); border-radius:var(--r-full); border:1px solid var(--border); background:var(--surface);` |
| 文字 | `--fs-13/500`，`--text-2` |
| 数量 | `--fs-12/400`，`--text-3`，与文字间距 4px |
| 悬停 | `background: var(--surface-hover); border-color: var(--border-strong); color: var(--text-1)` |
| 激活（当前分类在视口内 / 点击后 800ms 高亮） | `background: var(--brand-soft); border-color: var(--brand-soft-border); color: var(--brand-ink)` |
| 【刷该分类】图标 | swipe 16px，出现在胶囊**内部右侧**，`margin-left:6px; margin-right:-2px;` 默认 `opacity:0`（hover/激活/focus 出现），命中区 24×24；移动端**常显**（无 hover） |
| 边界渐隐 | 同最近观看：28px（桌面）/ 16px（移动），`var(--bg)` 渐变 |
| 分隔 | "全部" 标签在最左，与分类标签之间加 1px `var(--border)` 竖线（高 16px，`margin: 0 var(--sp-1)`） |

---

## 8. 视频卡片

### 8.1 盒模型

```css
.card{
  position: relative;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--r-lg);            /* 12px */
  overflow: hidden;                      /* 封面顶角由容器裁切 */
  transition: transform var(--dur-2) var(--ease-out),
              box-shadow var(--dur-2) var(--ease-out),
              border-color var(--dur-2) var(--ease-out);
}
.card:hover{
  transform: translateY(-2px);
  box-shadow: var(--sh-3);
  border-color: var(--border-strong);
}
.card:focus-visible{ outline: 2px solid var(--focus); outline-offset: 2px; }

.card-cover{ position: relative; aspect-ratio: 16 / 9; background: var(--surface-sunken); overflow: hidden; }
.card-cover img{
  width:100%; height:100%; object-fit: cover; display:block;
  opacity: 0; transition: opacity var(--dur-3) var(--ease-out);
}
.card-cover img.is-loaded{ opacity: 1; }

.card-body{ padding: var(--sp-2) var(--sp-3) var(--sp-3); }  /* 8 12 12 */
```

### 8.2 卡片内部元素清单

| 元素 | 位置 / 尺寸 | 视觉 |
|---|---|---|
| 封面 | 顶部，16:9，`border-radius: 12px 12px 0 0`（由容器 overflow 裁切） | 悬停 `img{transform:scale(1.03)}`，`--dur-4 --ease-out` |
| 标题 | body 首行，`min-height:40px; max-height:40px` | `font: 500 var(--fs-13)/20px`；`-webkit-line-clamp:2`；`--text-1`；**固定两行高度**保证网格行对齐 |
| 文件大小 | 标题下，`margin-top: 2px; min-height:18px` | `--fs-12/400`，`--text-3`，`tabular-nums`（`5.0 MB`，一位小数） |
| 时长角标 | `bottom: 6px; left: 6px`，`height:17px; padding:0 5px; border-radius:var(--r-xs)` | `background: rgba(0,0,0,.72); color:#fff; font: 500 11px/17px;` `tabular-nums`；`pointer-events:none` |
| 收藏按钮 | `top: 6px; right: 6px`，28×28 `--r-full` | 默认 `background: rgba(12,20,32,.46); backdrop-filter: blur(6px);` 图标 16px 空心 `#fff` stroke 1.8 |
| 收藏按钮悬停 | `scale(1.06)`，底 `rgba(12,20,32,.68)` | 空心态 → 图标变实心预览（`--fav`） |
| 收藏已选中 | 底 `#fff`，心形实心 `--fav` stroke `--fav` | 出现时 `--ease-pop 240ms` 缩放 1 → 1.14 → 1 |
| 【刷】小图标 | **`bottom: 8px; right: 8px`**，26×26，`--r-sm`(8px) | 默认 `background: rgba(22,119,255,.92); color:#fff;` 图标 swipe 14px stroke 2 |
| 【刷】悬停 | `background: var(--brand-active); transform: scale(1.06) translateY(-1px);` `--dur-2 --ease-out` | `title="刷这个分类"` / `aria-label="进入该分类刷流"` |
| 【刷】移动端 | 常显，尺寸不变（26px 触控由 `::after` 扩到 40×40） | 不加 hover 动画 |
| 观看进度条 | **封面底部覆盖**，`left:0; right:0; bottom:0; height:3px` | track `rgba(0,0,0,.32)`；fill `var(--brand)`（深色主题 `--brand`）；`border-radius:0`；右下角被封面圆角裁切 |

```css
/* 右下角【刷】图标 */
.card-stream{
  position:absolute; right:var(--sp-2) bottom:var(--sp-2);
  width:26px; height:26px; border-radius:var(--r-sm);
  display:grid; place-items:center; border:0;
  background: rgba(22,119,255,.92);
  box-shadow: 0 1px 4px rgba(0,0,0,.28);
  transition: background var(--dur-2) var(--ease-out),
              transform var(--dur-2) var(--ease-out);
}
.card-stream svg{ width:14px; height:14px; stroke-width:2; color:#fff; }
.card-stream:hover{ background: var(--brand-active); transform: scale(1.06) translateY(-1px); }
.card-stream::after{ content:""; position:absolute; inset:-7px; } /* 40×40 命中区 */

/* 底部 3px 进度条 */
.card-progress{ position:absolute; left:0; right:0; bottom:0; height:3px; background: rgba(0,0,0,.32); }
.card-progress > i{ display:block; height:100%; background: var(--brand); }
```

> 冲突规避：**时长角标在左下，【刷】在右下**，两者水平间距 ≥ 40px，小卡（≥158px）也不会重叠。

### 8.3 卡片状态总表

| 状态 | 表现 |
|---|---|
| 默认 | 白底 + 1px `--border` + 无阴影 |
| 悬停 | `translateY(-2px)` + `--sh-3` + border 变 `--border-strong` + 封面 `scale(1.03)` |
| 按下 | `translateY(0)`，阴影回 `--sh-1`，`--dur-1` |
| 聚焦 | `outline: 2px solid var(--focus); offset: 2px` |
| 已收藏 | 收藏按钮变实心红，卡片其他不变（**不描红边框**） |
| 封面加载失败 | `--surface-sunken` 底 + 居中 retry 图标 20px `--text-4`，**不显示破图** |
| 封面加载中 | `--surface-sunken` 静态底（不再叠 shimmer，避免整屏闪） |

---

## 9. 骨架屏 / 空状态 / 错误

### 9.1 骨架卡片

```css
.sk{ background: var(--surface); border:1px solid var(--border); border-radius: var(--r-lg); overflow:hidden; }
.sk-cover{ aspect-ratio:16/9; }
.sk-body{ padding: var(--sp-2) var(--sp-3) var(--sp-3); }

/* 微光 */
.sk-cover, .sk-line{
  background:
    linear-gradient(100deg,
      var(--sk-base) 28%, var(--sk-hi) 46%, var(--sk-base) 64%);
  background-size: 220% 100%;
  animation: sk-sheen 1400ms linear infinite;
}
@keyframes sk-sheen{
  from{ background-position: 140% 0; }
  to  { background-position: -60% 0; }
}
.sk-line{ height:12px; border-radius:4px; }
.sk-line + .sk-line{ margin-top: var(--sp-1); }
.sk-line.w-92{ width:92%; }
.sk-line.w-64{ width:64%; }
.sk-line.meta{ height:10px; width:38%; margin-top: var(--sp-2); }

@media (prefers-reduced-motion: reduce){
  .sk-cover, .sk-line{ animation: none; background: var(--sk-base); }
}
```

- 数量：**桌面 8 张（2 行 × 4）**，平板 6 张，手机 6 张（3 行 × 2）。
- 排布：`cover(16:9)` → 12px 间隔 → 标题行 92% → 4px → 标题行 64% → 8px → meta 行 38%。
- 骨架卡**不显示**收藏按钮与【刷】图标（避免"假按钮"）。
- 首屏骨架与真实卡片**同高同位**（标题固定两行高度是关键）。

### 9.2 空状态

- 容器：`padding: var(--sp-7) var(--sp-4)`，居中，`border-radius: var(--r-xl)`，`border: 1px dashed var(--border)`。
- 图标 40px `--text-4`；主文案 `--fs-14/500 --text-2`；副文案 `--fs-13 --text-3`；间距 8 / 4。
- 行动按钮：次要按钮（`height:32px; padding:0 var(--sp-3); border:1px solid var(--border); border-radius:var(--r-full); --fs-13 --text-1;` hover 底 `--surface-hover`），`margin-top: var(--sp-4)`。

### 9.3 错误

- 图标：retry，32px，`--err`。
- 文案：`加载失败`（`--fs-14/500 --text-1`）+ 原因一行（`--fs-12 --text-3`）。
- 按钮：主按钮同 5.3 但 `height:32px`、字号 13px。
- 容器：`--err-soft` 底 + `--err` 20% 边框，`padding: var(--sp-5)`，`border-radius: var(--r-lg)`。

### 9.4 Toast

- `position: fixed; left:50%; bottom: calc(88px + env(safe-area-inset-bottom)); transform: translateX(-50%);`
- `background: rgba(0,0,0,.82); color:#fff; font: var(--fs-13)/20px; padding: 10px 16px; border-radius: var(--r-sm);`
- 入场：`opacity 0→1, translateY(8px)→0`，`--dur-3 --ease-out`；停留 **1800ms**（与 ux-spec 全站统一值一致），出场 `--dur-2`。
- 桌面与刷流层共用；刷流层 `z-index: var(--z-toast)`。

---

## 10. 刷流层视觉

### 10.1 分层结构

```
.stream (fixed inset:0, z-index:900, bg #000, overscroll-behavior:none, touch-action:none)
 └ .stream-outer (flex center, padding-top: env(safe-area-inset-top))
    └ .stream-stage (9:16 约束盒, position:relative)
       ├ video (100% / object-fit:contain / bg #000)
       ├ .scrim-top    (120px 上渐变)
       ├ .scrim-bottom (240px 下渐变)
       ├ .btn-back     (左上)
       ├ .rail         (右侧按钮组)
       ├ .meta         (底部信息栏)
       ├ .center-ind   (中央播放/暂停)
       └ .progress     (3px 进度条，贴 stage 底)
```

### 10.2 9:16 约束（唯一正确写法）

```css
.stream-outer{
  position: fixed; inset: 0; z-index: var(--z-stream);
  background: var(--s-bg);
  display: flex; align-items: center; justify-content: center;
  padding-top: env(safe-area-inset-top);
  padding-bottom: env(safe-area-inset-bottom);
  overscroll-behavior: none;
}

.stream-stage{
  /* 可用高度：视口高 - 上下留白；PC 端再夹一个硬上限 */
  --avail: calc(100vh - var(--stage-gutter) * 2);
  --avail: calc(100dvh - var(--stage-gutter) * 2);   /* dvh 覆盖 vh，老浏览器回落 */
  --avail: min(calc(100dvh - var(--stage-gutter) * 2), 960px);

  width: min(100%, calc(var(--avail) * 9 / 16));
  aspect-ratio: 9 / 16;
  max-height: var(--avail);
  position: relative;
  margin-inline: auto;
  background: #000;
}
```

**为什么这样写**：宽度 = `min(视口宽, 可用高 × 9/16)`，高度由 `aspect-ratio` 反推 → 无论视口更"宽"还是更"高"，容器**永远精确 9:16 且不溢出**，不依赖 `object-fit` 兜底。`100dvh` 解决 iOS 地址栏导致的 `100vh` 溢出。

| 视口 | `--stage-gutter` | stage 实际尺寸 |
|---|---|---|
| 375×812（iPhone X） | 24 | `width=min(375, 428.4)=375`，`height=375×16/9=666.7`，上下各留 72.6 |
| 390×844 | 24 | 390 × 693.3 |
| 768×1024（iPad 竖） | 24 | `min(768, 544)=544` × 967 |
| 1440×900（PC） | 48 | `avail=min(804,960)=804`；`width=min(1440, 452.25)=452.25` × 804 |
| 2560×1440（大屏） | 48 | `avail=min(1344,960)=960`；`width=540` × 960（有硬上限，不无限拉高） |
| 812×375（横屏手机） | 8 | `avail=359`；`width=201.9` × 359 |

- `video`：`width:100%; height:100%; object-fit:contain; background:#000;` —— 非 9:16 素材在 stage 内黑边填充，**不裁切不变形**，且因为 stage 本身是黑的，黑边完全不可见。
- 桌面端不要给 stage 加圆角和阴影（保持"视频直贴黑场"的沉浸感）。

### 10.3 上下安全区渐变遮罩

```css
.scrim-top, .scrim-bottom{ position:absolute; left:0; right:0; pointer-events:none; z-index:1; }
.scrim-top{
  top:0; height:120px;
  background: linear-gradient(180deg, rgba(0,0,0,.58) 0%, rgba(0,0,0,.22) 52%, transparent 100%);
}
.scrim-bottom{
  bottom:0; height:240px;
  background: linear-gradient(0deg,
    rgba(0,0,0,.78) 0%, rgba(0,0,0,.56) 26%, rgba(0,0,0,.24) 62%, transparent 100%);
}
```

- 遮罩**必须存在**，否则白底素材上文字不可读。移动端 `--stage-gutter:24` 时遮罩仍贴 stage 边，视觉上会离屏幕底 24px —— 若要让遮罩延伸到屏幕底，把 `.scrim-bottom` 改为 `bottom: calc(-1 * var(--stage-gutter))`、`height: calc(240px + var(--stage-gutter))`（推荐，视觉更连贯）。
- 遮罩只压画面下 1/3，**不得**上移到标题以上。

### 10.4 右侧操作按钮组（rail）

```css
.rail{
  position: absolute; right: 10px; top: 50%; transform: translateY(-50%);
  display: flex; flex-direction: column; gap: 18px;
  z-index: 3;
}
.rail-item{ position: relative; display:flex; flex-direction:column; align-items:center; gap: 4px; }

.rail-btn{
  width: 44px; height: 44px; border-radius: var(--r-full);
  display: grid; place-items: center;
  background-color: var(--s-glass);          /* 底色留在 background-color */
  background-image: none;                    /* 悬停叠一层暗色 veil，不替换底色 */
  border: 1px solid var(--s-glass-border);
  -webkit-backdrop-filter: blur(8px) saturate(1.2);
  backdrop-filter: blur(8px) saturate(1.2);
  box-shadow: var(--s-shadow-btn);
  color: var(--s-text-1);
  transition: background-image var(--dur-2) var(--ease-out),
              border-color var(--dur-2) var(--ease-out),
              transform var(--dur-2) var(--ease-out);
}
.rail-btn svg{ width:24px; height:24px; stroke-width:1.8; }

.rail-btn:hover{
  background-image: linear-gradient(var(--s-glass-veil), var(--s-glass-veil));
  border-color: rgba(255,255,255,.28);       /* 黑底素材上唯一的 hover 可见反馈 */
  transform: scale(1.06);
}
.rail-btn:active{
  background-image: linear-gradient(var(--s-glass-veil-active), var(--s-glass-veil-active));
  border-color: rgba(255,255,255,.34);
  transform: scale(.98);
}
.rail-btn[disabled]{
  color: rgba(255,255,255,.42);
  cursor: not-allowed;
  transform: none;
}
.rail-btn[disabled]:hover{ background-image: none; border-color: var(--s-glass-border); }

/* 文字标签必须带胶囊底：裸文字压在白底素材上不可读 */
.rail-label{
  display: inline-flex; align-items: center; justify-content: center;
  height: 16px; padding: 0 5px; border-radius: var(--r-xs);
  background: var(--s-glass-label);
  -webkit-backdrop-filter: blur(4px); backdrop-filter: blur(4px);
  font: 500 var(--fs-11)/16px var(--font-sans);
  color: var(--s-text-1);
  text-shadow: var(--s-text-shadow);
  max-width: 56px; overflow: hidden; white-space: nowrap;
  font-variant-numeric: tabular-nums;
}
```

| # | 按钮 | 图标（24×24, stroke 1.8） | 文字标签 | 尺寸 | 特殊态 |
|---|---|---|---|---|---|
| 1 | 收藏 | heart 空心 | `收藏` / `已收藏` | 44 / 图标 24 | **已收藏：底翻白 `#ffffff`**、边框 `#ffffff`、心形 fill+stroke `#ff2d55`（红压白 3.65:1，红压深玻璃只有 1.05:1，故必须翻白，与卡片收藏按钮同一语法）；切换 `--ease-pop 240ms`，scale 1→1.18→1；标签仍白字 |
| 2 | 循环模式 | 三态（见 §11） | `连播` / `循环` / `停止` | 44 / 图标 24 | 循环/停止态：底色**不变**，图标下方叠 13×13 圆点（`#fff`，`--r-full`，`bottom:3px; right:3px`）表示"非默认"；`loopSingle` 额外把数字 `1` 画在图标中央 |
| 3 | 复制链接 | copy | `链接` / `已复制` | 44 / 图标 24 | 成功：图标换 check、**颜色保持 `#fff`**（绿色 `#30d158` 压中灰素材仅 1.71:1，不达标，已弃用）、标签文字换「已复制」；同时弹 toast「链接已复制」 |
| 4 | 音量 | volume-on / volume-off | `有声` / `静音` | 44 / 图标 24 | 静音态：图标换 volume-off 斜杠版，**标签文字仍 `#fff`**（压暗会掉到 3.05:1）；`aria-pressed` 同步 |

- **垂直节奏**：按钮 44 + 标签 16 + gap 4 = 64 为一项，项间距 18 → 4 项总高 `64×4 + 18×3 = 310px`。
- **位置**：`top:50%` 居中。**横屏 / 矮视口（height ≤ 480）整体走 §10.14 降级稿，不要把 rail 硬塞进 stage**。
- **命中区**：≥44×44 已达标，无需扩展；按钮间距 18px 保证不误触。
- **遮挡规避**：`.meta` 右侧 `padding-right: 76px`（44 + 10 + 22），标题永不压到 rail。
- 桌面端 rail `right: 16px`（stage 窄，稍微多留一点呼吸）。
- **白底素材对比度（必读）**：rail 叠在未加遮罩的视频画面上，最坏情况是纯白素材。
  | 元素 | 合成后底色 | 对比度 | 判定 |
  |---|---|---|---|
  | 24px 白色图标 on `--s-glass .46` | `#8A8A8A` | **3.47:1** | 过 3:1（图形标准 WCAG 1.4.11） |
  | 11px 白字 on 胶囊 `--s-glass-label .58` | `#6B6B6B` | **5.32:1** | 过 4.5:1（文字标准） |
  | 若用原 `.34` 玻璃 + 裸白字 | `#A8A8A8` / 画面本体 | 2.33:1 / 1:1 | **不合格，已废弃** |
  验收时必须用一条**白底/高亮素材**过一眼 rail 与底部标签（见 §14）。

### 10.5 底部信息栏

```css
.meta{
  position:absolute; left:0; right:0; bottom:0; z-index:3;
  padding: 0 76px calc(var(--sp-4) + env(safe-area-inset-bottom)) var(--sp-4);
  display: flex; flex-direction: column; gap: var(--sp-2);
  pointer-events: none;              /* 文字不拦截点击，按钮单独开 */
}
.meta > *{ pointer-events: auto; }

.meta-title{
  font: 600 var(--fs-14)/22px var(--font-sans);   /* 移动端 14/22 */
  color: var(--s-text-1);
  text-shadow: var(--s-text-shadow);
  display: -webkit-box; -webkit-box-orient: vertical;
  -webkit-line-clamp: 2; overflow: hidden;
  max-width: 100%;
}
@media (min-width:940px){
  .meta-title{ font-size: var(--fs-20); line-height: 28px; }  /* 桌面 20/28 */
}
.meta-row{ display:flex; align-items:center; gap: var(--sp-2); }

.meta-pill{
  height: 22px; padding: 0 var(--sp-2); border-radius: var(--r-full);
  display: inline-flex; align-items: center; gap: 4px;
  background: rgba(255,255,255,.14);
  border: 1px solid rgba(255,255,255,.16);
  color: var(--s-text-1);
  font: 500 var(--fs-12)/22px var(--font-sans);
  -webkit-backdrop-filter: blur(4px); backdrop-filter: blur(4px);
  max-width: 140px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.meta-pos{
  font: 500 var(--fs-12)/18px var(--font-sans);
  color: var(--s-text-3);
  font-variant-numeric: tabular-nums;
  text-shadow: var(--s-text-shadow);
}
.meta-pos b{ color: var(--s-text-1); font-weight: 600; }
```

- 队列位置渲染为 `**3** / 42`（当前白 600，总数 `--s-text-3`），中间用 ` / ` 分隔（前后各一个空格）。
- 标题最多 2 行（`-webkit-line-clamp:2`）；移动端 `--fs-14/22`；`≥940px` 用 `--fs-20/28`。
- 顺序：标题 → 8px（`--sp-2`，即容器 `gap`）→ 分类胶囊 + 队列位置（同一行，`gap:8px`）。
- 底部间距：`16px + safe-area`（stage 已被 `--stage-gutter` 抬高，实际离屏幕底 = 16 + 24 = 40px）。

### 10.6 左上返回

```css
.btn-back{
  position:absolute; left: 8px; top: calc(8px + env(safe-area-inset-top));
  width: 40px; height: 40px; border-radius: var(--r-full);
  z-index: 3;
  display: grid; place-items: center;
  background-color: var(--s-glass);
  border: 1px solid var(--s-glass-border);
  -webkit-backdrop-filter: blur(8px); backdrop-filter: blur(8px);
  color: var(--s-text-1);
}
.btn-back svg{ width:24px; height:24px; stroke-width:1.8; }
.btn-back:hover{ background-image: linear-gradient(var(--s-glass-veil), var(--s-glass-veil)); }
```

- 仅图标，无文字（避免与标题争空间）。
- 桌面端 `left: 12px`；`aria-label="返回目录"`。
- 退出时**不要**淡出整层（太快会闪），用 160ms `opacity` 收尾。

### 10.7 3px 进度条

```css
.progress{
  position:absolute; left:0; right:0; bottom:0; z-index:4;
  height: 14px;                      /* 命中区，视觉只有 3px */
  display:flex; align-items:flex-end;
  cursor: pointer; touch-action: none;
}
.progress-track{
  position: relative; width:100%; height:3px;
  background: var(--s-track);
  transition: height var(--dur-2) var(--ease-out);
}
.progress:hover .progress-track,
.progress.is-dragging .progress-track{ height: 5px; }

.progress-buffer{ position:absolute; inset:0 auto 0 0; background: var(--s-buffer); }
.progress-fill  { position:absolute; inset:0 auto 0 0; background: var(--s-fill); }

.progress-handle{
  position:absolute; top:50%; width:12px; height:12px; border-radius:var(--r-full);
  background:#fff; transform: translate(-50%,-50%) scale(0);
  box-shadow: 0 1px 4px rgba(0,0,0,.5);
  transition: transform var(--dur-2) var(--ease-pop);
}
.progress:hover .progress-handle,
.progress.is-dragging .progress-handle{ transform: translate(-50%,-50%) scale(1); }

.progress-time{
  position:absolute; bottom: 18px; transform: translateX(-50%);
  background: rgba(0,0,0,.72); color:#fff;
  font: 500 11px/16px var(--font-sans); font-variant-numeric: tabular-nums;
  padding: 2px 6px; border-radius: var(--r-xs);
  white-space: nowrap; pointer-events: none;
  opacity: 0; transition: opacity var(--dur-1);
}
.progress.is-dragging .progress-time{ opacity: 1; }
```

| 项 | 值 |
|---|---|
| 轨道高 | **3px**（`--s-track` = `rgba(255,255,255,.26)`） |
| 缓冲 | `--s-buffer` = `rgba(255,255,255,.42)` |
| 已播 | `--s-fill` = `#ffffff`（纯白，不用品牌蓝，黑底上蓝会脏） |
| hover / 拖动 | 轨道增至 **5px**（`--dur-2`），手柄 12px 白圆淡入 |
| 时间提示 | 手柄上方 18px，`11px/500` 等宽数字，`0:42 / 1:30`，仅拖动时显示 |
| 命中区 | 14px 高，横向铺满 stage 宽 |
| 圆角 | 0（贴边直角，与屏幕边缘对齐；被 stage 自身裁切） |
| 不变形 | 水合前 `width:0`，`transition: width 80ms linear`（避免 1s 一跳） |

### 10.8 中央播放 / 暂停指示

```css
.center-ind{
  position:absolute; inset:0; z-index:2;
  display:grid; place-items:center; pointer-events:none;
}
.center-ind-dot{
  width: 72px; height: 72px; border-radius: var(--r-full);
  display:grid; place-items:center;
  background: rgba(0,0,0,.42);
  -webkit-backdrop-filter: blur(10px); backdrop-filter: blur(10px);
  color:#fff;
  opacity:0; transform: scale(.92);
  transition: opacity var(--dur-2) var(--ease-out), transform var(--dur-2) var(--ease-out);
}
.center-ind-dot svg{ width:36px; height:36px; }
.center-ind.is-on .center-ind-dot{ opacity:1; transform: scale(1); }
```

- 暂停态：显示 **play** 三角（36px，实心白），**常驻**（暂停时必须能看出是暂停）。
- 播放态：显示 **pause** 图标，**自动 500ms 后淡出**（`opacity 0`，200ms）。
- 冷启动/缓冲：显示 play 图标 + 外圈 20px 旋转细环（1px `rgba(255,255,255,.35)`，1s linear infinite）。
- 图标切换不做位移，只在同一 72px 圆内热替换。

### 10.9 切条过渡

| 阶段 | 参数 |
|---|---|
| 跟手位移 | `translateY(dy)`，`dy` 阻尼 = `rawDy * 0.55`，无 transition |
| 过阈值（屏高 18%，最小 96px） | `--dur-4`(420ms) `--ease-out`，旧条 `translateY(-8%)` + `opacity→0`，新条从 `translateY(8%)` + `opacity 0` 到 0/1 |
| 未过阈值 | 回弹 `--dur-3`(260ms) `--ease-out` |
| 边界 | 只允许 32px 位移（橡皮筋 `dy * 0.2`），松手回弹 + toast |

### 10.10 刷流层焦点态

- 键盘焦点环：`outline: 2px solid #fff; outline-offset: 2px;`（黑底上白环，不用品牌蓝）。
- tab 顺序：返回 → 收藏 → 循环 → 复制 → 音量 → 进度条。
- 浮层（§15.2 结束条 / §15.3 错误卡）出现时：tab 顺序改为 浮层内按钮优先，浮层打开期间 `Escape` 先关浮层、再退刷流。

### 10.12 播放错误 / 超时卡片

> 编号说明：原 §10.11（结束条"居中卡片"方案）已整节删除，**编号不复用**，以免 §15 / §17 / ux-spec / 代码注释里已有的 `§10.12–§10.14` 引用失效。结束条的唯一有效规范是 **§15.2**。

**一套样式盖两种状态**，只有文案与图标颜色不同。卡片尺寸、圆角、内边距、按钮层级见 §15.3（同一个 `.err-card` 基础类 + `.stream-card--error` 修饰）。

```css
.stream-card--error{ gap: var(--sp-3); }
.stream-card--error .stream-card-icon{ color: #ffffff; }   /* 白色：刷流层只有一个强调色，错误语义靠文案 */
```

| 变体 | 触发 | 图标 | 主文案 | 主按钮 | 次按钮 |
|---|---|---|---|---|---|
| 加载失败 | `error` 事件 / `MEDIA_ERR_*` | `retry` 28px **`#ffffff`** | 「这条视频加载失败了」 | 「重试」 | 「跳过这条」 |
| 15s 超时 | `loadstart` 后 15s 仍 `readyState < 3` | `retry` 28px **`#ffffff`** | 「网速有点慢，这条还没加载出来」 | 「再等等」 | 「跳过这条」 |

- 副文案（可选，两种都有）：失败「文件格式不支持」/「网络中断」；超时「已等待 15 秒」，`--fs-12` `--s-text-3`，`tabular-nums`。**不露技术错误码**（挂 `data-err`）。
- **主按钮统一白底**（`sc-btn--primary`），次按钮描边（`sc-btn--ghost`）—— 与 §15.2 结束条保持同一视觉语法：**白底 = 前进，描边 = 离开**。
- 「重试」点击后按钮进入 loading：文字换「重试中」+ 图标位置放 14px 旋转环，禁用态 `opacity: .6`，`cursor: default`；失败可再次触发。
- 「跳过这条」= 索引 +1（若已是末条 → 触发 §15.2 结束条，不弹 toast）。
- 错误态**保留** rail 与底部信息栏（用户仍能收藏 / 复制 / 切模式），只把中央换成卡片。
- 错误卡片出现时隐藏 `.center-ind`（避免两个中央元素打架）。
- 入场/出场同 §15.3。**重试策略（与 ux-spec §5.4 一致）**：出卡**前**允许 2 次静默重试（0 / 800 / 2000ms，无 toast、无卡片，用户只看到封面 + 加载环）；**出卡后 0 次**自动重试（避免弱网无限请求，重试必须由用户点）。

### 10.13 iOS 声音气泡

**目的**：iOS 下 `<video>` 默认静音且必须用户手势才能出声，进入刷流时必须主动引导一次。

```css
.sound-tip{
  position: absolute;
  right: calc(100% + 10px);        /* 挂在 rail-item 内，自动贴音量按钮左侧 */
  top: 50%; transform: translate(6px, -50%);
  display: inline-flex; align-items: center; gap: 4px;
  padding: 6px 10px; border-radius: var(--r-sm);   /* 8 */
  background: rgba(0,0,0,.72);
  -webkit-backdrop-filter: blur(8px); backdrop-filter: blur(8px);
  color: var(--s-text-1);
  font: 500 var(--fs-12)/18px var(--font-sans);
  white-space: nowrap;
  box-shadow: var(--s-shadow-btn);
  opacity: 0; pointer-events: none;
  transition: opacity var(--dur-3) var(--ease-out),
              transform var(--dur-3) var(--ease-out);
  z-index: 5;
}
.sound-tip.is-on{ opacity: 1; transform: translate(0, -50%); pointer-events: auto; cursor: pointer; }

/* 指向音量按钮的小三角 */
.sound-tip::after{
  content: ""; position: absolute; right: -4px; top: 50%;
  width: 8px; height: 8px; margin-top: -4px;
  background: rgba(0,0,0,.72);
  transform: rotate(45deg);
  border-radius: 1px;
}
```

| 项 | 值 |
|---|---|
| 文案 | 「轻点右侧喇叭，开启声音」（不可改字，最长 13 字） |
| 锚点 | `.rail-item`（音量项）内的绝对定位，`right: calc(100% + 10px)`，`top: 50%` |
| 尺寸 | 高 30px（padding 6 + line 18），文字 12px，`--r-sm`，箭头 8×8 |
| 出现 | 首次进入刷流 + iOS + 未开声：延迟 800ms 出现(`--dur-3`)，3s 后自动淡出(`--dur-2`) |
| 消失 | 点击气泡本身 / 点击音量按钮 / 切条 / 退出刷流，立即 `--dur-2` 淡出 |
| 记忆 | 一旦点过音量按钮，本次会话不再出现（不写 localStorage，避免"永远唤不醒"） |
| 层级 | `z-index: 5`，高于 rail 按钮 |
| 无障碍 | `role="status" aria-live="polite"`，文字即按钮说明，不额外加 aria-label |
| 移动端宽度 | 375 视口下：rail 右 10 + 44 = 54，气泡右边缘在 x=321，向左延伸约 168px → 起点 153，**不与左侧返回按钮相交**；`<360px` 视口把文案截为「点右侧喇叭开声音」 |

### 10.14 横屏 / 矮视口降级稿（812×375，最高风险场景）

**问题**：横屏时 stage 只有 `201.9 × 359`，4 项 rail 需 310px，居中必然压标题；底部信息栏还需 68px。

**方案：rail 直接搬到 stage 外面的黑场里**（横屏左右各有 305px 黑边），视频画面 100% 不被遮挡，标题拿到完整宽度。这比"缩小+下沉 rail"更彻底，且视觉上更像"竖屏播放器 + 侧边操作栏"。

```css
@media (orientation: landscape) and (max-height: 480px){
  :root{ --stage-gutter: 8px; }        /* stage = 201.9 × 359 */

  .rail{
    left: calc(100% + 16px);           /* 关键：出 stage，不吃画面 */
    right: auto; top: 50%; transform: translateY(-50%);
    gap: 10px;
  }
  .rail-btn{ width: 36px; height: 36px; }
  .rail-btn svg{ width: 20px; height: 20px; }
  .rail-label{ height: 16px; padding: 0 4px; }   /* 字号仍 11px，不破阶梯 */

  .meta{ padding: 0 var(--sp-3) calc(var(--sp-2) + env(safe-area-inset-bottom)) var(--sp-3); gap: var(--sp-1); }
  .meta-title{
    font: 600 var(--fs-13)/18px var(--font-sans);
    -webkit-line-clamp: 1;             /* 单行 */
  }
  .meta-pill{ height: 18px; font: 500 11px/18px var(--font-sans); padding: 0 6px; }

  .btn-back{ width: 32px; height: 32px; top: 6px; left: 6px; }
  .btn-back svg{ width: 20px; height: 20px; }

  .center-ind-dot{ width: 56px; height: 56px; }
  .center-ind-dot svg{ width: 28px; height: 28px; }

  .scrim-top{ height: 72px; }
  .scrim-bottom{ height: 140px; }
}
```

**核算（812×375）**

| 项 | 计算 | 结果 |
|---|---|---|
| stage | `avail = 375 - 8×2 = 359`；`width = min(812, 359×9/16)` | `201.9 × 359`，居中 → 左 305 / 右 305 黑边 |
| rail | 4 × (36 + 4 + 16) + 3 × 10 = 224 + 30 | **254px**，居中占 y 52–306 |
| rail 横向 | stage 右缘 507 + 16 = 523，宽 36 | 523–559，离屏幕右 253px，**不越界** |
| 与信息栏冲突 | rail 在 stage 外（x 523+），信息栏在 x 12–190 | **零重叠**（右 padding 从 76 降到 12，标题宽 178px） |
| 底部信息栏 | 8 + 18(标题) + 4 + 18(胶囊行) + 8 | 56px，占 y 303–359 |

**同时适用于**：`@media (max-height: 480px)` 的矮横屏 iPad 分屏、Windows 小窗；判断依据只用 `orientation` + `max-height`，不要用 `max-width`。

**禁止**：横屏下给 stage 加 `scale()` 缩放到能塞下 rail（画面变糊）；横屏下隐藏 rail 或把按钮塞进"更多菜单"（功能缺失，需求 §3 要求 4 个按钮常驻）。

---

## 11. 图标规范

### 11.1 统一规格

```css
svg.i{
  width: 24px; height: 24px;      /* 用 width/height 缩放到各尺寸，不写死 path */
  flex: none; display: block;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.8;
  stroke-linecap: round;
  stroke-linejoin: round;
}
```

- **全部内联 SVG**，禁止 icon font / 外部 svg sprite 文件（会破坏单文件交付）。
- 统一 `viewBox="0 0 24 24"`，`stroke-width:1.8`；实心图标（play/pause/心形激活）用 `fill="currentColor" stroke="none"`。
- 尺寸用法：**12 / 14 / 16 / 18 / 20 / 24 / 36** 七档，禁止 15、17、22 等中间值。

| 尺寸 | 用途 |
|---|---|
| 12 | 搜索框清空（在 18 圆内）、时间提示内的小图标 |
| 14 | 卡片右下【刷】 |
| 16 | 卡片收藏按钮、chips 内【刷该分类】、折叠箭头、导航搜索、导航【刷视频】按钮 |
| 18 | 导航收藏心、主题切换 |
| 20 | 空状态/错误状态图标 |
| 24 | 标准按钮、刷流 rail 全部按钮、返回 |
| 36 | 刷流中央播放指示 |

### 11.2 图标清单（path 可直接用）

> 所有 path 放在 `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">` 内。

| # | 名称 | 用途 | path / 元素 |
|---|---|---|---|
| 1 | `arrow-left` | 刷流返回 | `<path d="M14.5 5.5 8 12l6.5 6.5"/>` |
| 2 | `search` | 搜索框左图标 | `<circle cx="10.8" cy="10.8" r="6.3"/><path d="M15.4 15.4 20 20"/>` |
| 3 | `heart` | 收藏（空心） | `<path d="M12 20.3c-1.7-1.2-7.4-5-7.4-9.2A4.2 4.2 0 0 1 12 8.4a4.2 4.2 0 0 1 7.4 2.7c0 4.2-5.7 8-7.4 9.2z"/>` |
| 4 | `heart-fill` | 收藏（实心） | 同 #3，另加 `fill="currentColor" stroke="currentColor" stroke-width="1"` |
| 5 | `repeat` | 循环 · 顺序连播 | `<path d="M6.4 8.4h9.4a3 3 0 0 1 3 3v1"/><path d="M15 5.6l3.2 2.8L15 11.2"/><path d="M17.6 15.6H8.2a3 3 0 0 1-3-3v-1"/><path d="M9 18.4l-3.2-2.8L9 12.8"/>` |
| 6 | `repeat-one` | 循环 · 单条循环 | #5 的四条 path + `<text x="12" y="14.9" text-anchor="middle" font-size="7.5" font-weight="700" fill="currentColor" stroke="none" font-family="inherit">1</text>` |
| 7 | `play-stop` | 循环 · 播完停止 | `<path d="M7 6.6v10.8l8.2-5.4z" fill="currentColor" stroke="none"/><path d="M18.4 6.2v11.6"/>` |
| 8 | `copy` | 复制链接 | `<rect x="8.4" y="8.4" width="11.4" height="11.4" rx="2"/><path d="M15.4 5.6V5a1.6 1.6 0 0 0-1.6-1.6H5.6A1.6 1.6 0 0 0 4 5v8.2a1.6 1.6 0 0 0 1.6 1.6h.6"/>` |
| 9 | `check` | 复制成功 | `<path d="M5.4 12.6l4.2 4.2 9-9.6"/>` |
| 10 | `volume-on` | 有声 | `<path d="M4.6 9.6h3.1L12 6.1v11.8L7.7 14.4H4.6z"/><path d="M15.3 9.5a3.7 3.7 0 0 1 0 5"/><path d="M17.9 6.9a7.3 7.3 0 0 1 0 10.2"/>` |
| 11 | `volume-off` | 静音 | `<path d="M4.6 9.6h3.1L12 6.1v11.8L7.7 14.4H4.6z"/><path d="M15.6 9.6l4.6 4.8"/><path d="M20.2 9.6l-4.6 4.8"/>` |
| 12 | `play` | 播放 / 中央指示 | `<path d="M8.9 5.5v13l10.2-6.5z" fill="currentColor" stroke="none"/>` |
| 13 | `pause` | 暂停 / 中央指示 | `<rect x="8" y="5.4" width="3" height="13.2" rx="1.1" fill="currentColor" stroke="none"/><rect x="13" y="5.4" width="3" height="13.2" rx="1.1" fill="currentColor" stroke="none"/>` |
| 14 | `swipe` | 刷流（导航按钮 / 卡片【刷】/ 标签【刷】） | `<path d="M8.4 8.6 12 5l3.6 3.6"/><path d="M8.4 15.4 12 19l3.6-3.6"/>` |
| 15 | `chevron-down` | 分类折叠 | `<path d="M6.6 9.6 12 15l5.4-5.4"/>`（折叠态 `rotate(-90deg)`） |
| 16 | `sun` | 浅色主题 | `<circle cx="12" cy="12" r="4.1"/><path d="M12 3.2v2.1M12 18.7v2.1M3.2 12h2.1M18.7 12h2.1M6 6l1.5 1.5M16.5 16.5 18 18M18 6l-1.5 1.5M7.5 16.5 6 18"/>` |
| 17 | `moon` | 深色主题 | `<path d="M20.2 13.7A8.6 8.6 0 0 1 10.3 3.8a8.6 8.6 0 1 0 9.9 9.9z"/>` |
| 18 | `retry` | 错误重试 | `<path d="M19.4 12a7.4 7.4 0 1 1-2.2-5.3"/><path d="M19.4 4.5v4.7h-4.7"/>` |
| 19 | `x` | 清空搜索 | `<path d="M7.6 7.6l8.8 8.8M16.4 7.6l-8.8 8.8"/>` |
| 20 | `brand` | 站点标记（24×24） | `<rect x="6.8" y="3.4" width="10.4" height="17.2" rx="2.4"/><path d="M11 10.2v3.6l3.2-1.8z" fill="currentColor" stroke="none"/>` |

- 心形实心用于两处：卡片收藏激活（16px，`--fav`）、刷流 rail 收藏激活（24px，`--s-fav`）。
- 【刷】图标在 14px 下若线条糊，把 `stroke-width` 提到 2（唯一允许的例外）。
- 所有纯图标按钮必须有 `aria-label`；有可见文字标签的（rail）加 `title` 可选。

---

## 12. 动效清单（时长 / 缓动必须取 token）

| 场景 | 属性 | 时长 | 缓动 |
|---|---|---|---|
| 卡片 hover 抬升 | `transform, box-shadow, border-color` | `--dur-2` | `--ease-out` |
| 封面放大 / 缩略图淡入 | `transform` / `opacity` | `--dur-4` / `--dur-3` | `--ease-out` |
| 按钮 hover 底色 | `background, color` | `--dur-1` | `linear` |
| 分类折叠 | `grid-template-rows`(0fr↔1fr) + `opacity` | `--dur-3` | `--ease-in-out` |
| 收藏切换 | `transform` 弹跳 | 240ms | `--ease-pop` |
| 骨架微光 | `background-position` | 1400ms | `linear` infinite |
| 刷流切条 | `transform, opacity` | `--dur-4` | `--ease-out` |
| 刷流回弹 | `transform` | `--dur-3` | `--ease-out` |
| 中央指示出入 | `opacity, transform` | `--dur-2` | `--ease-out` |
| 进度条 hover 增粗 | `height` | `--dur-2` | `--ease-out` |
| Toast | `opacity, transform` | `--dur-3` in / `--dur-2` out | `--ease-out` |
| 主题切换图标 | `opacity, rotate` | `--dur-3` | `--ease-out` |

```css
@media (prefers-reduced-motion: reduce){
  *, *::before, *::after{
    animation-duration: .01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: .01ms !important;
    scroll-behavior: auto !important;
  }
}
```

**禁止**：动效时长 > 500ms（骨架微光除外）；`ease-in`；同时动画超过 3 个属性；"呼吸""脉冲""发光"类装饰动画。

---

## 13. 禁止项（复审时逐条打勾）

1. **禁止假数据**：不出现播放量、点赞数、在线人数、等级、UP 主头像、评论数。卡片只有「标题 + 文件大小 + 时长」。rail 只有 4 个真实功能按钮。
2. **禁止渐变炫技**：渐变只允许两类 —— (a) 刷流层上下黑色 scrim；(b) 横向滚动条两端 `var(--bg)` 渐隐。**禁止**彩色渐变背景、渐变按钮、渐变文字、渐变边框、`linear-gradient` 做装饰纹理。
   （例外白名单：`.rail-btn` / `.btn-back` 的 hover 用 `linear-gradient(白veil,白veil)` 叠色，这是"叠层"不是"装饰渐变"。）
3. **禁止 icon font / 外部图标**：图标全部内联 `<svg>`，无 `<link>` 到字体/CDN。
4. **禁止假圆角**：只用 `--r-xs/sm/md/lg/xl/full` 六档，不出现 `border-radius: 7px`。
5. **禁止品牌色大面积**：`#1677ff` 不用于区块背景、扫过遮罩、卡片底色。
6. **禁止阴影堆叠**：单元素最多一层 `box-shadow`（focus 环除外）。
7. **禁止 emoji 当图标**，禁止 `text-shadow` 发光（刷流文字的可读性投影除外，且只能用 `--s-text-shadow`）。
8. **禁止移动端 hover 依赖**：所有 hover 才出现的信息（chips 内【刷】按钮）必须在 `<639px` 常显。
9. **禁止赌 `100vh`**：刷流层必须用 `dvh` + 回落，且宽度由 `min()` 约束。
10. **禁止布局抖动**：卡片标题固定两行高度、骨架与真实卡同高、进度条 `width` 前先 `opacity`。
11. **禁止刷流层用裸白字压在视频上**：rail 标签必须带 `--s-glass-label` 胶囊底；按钮 hover 必须用 veil 叠色而非替换底色（否则白底素材上按钮消失）。
12. **禁止在横屏下把 rail 塞进 stage**：`orientation: landscape && max-height ≤ 480px` 一律走 §10.14 外挂方案。
13. **禁止在 `--brand` 填充上放白字**（图形 / 非文本除外）：`#1677ff` + `#fff` 只有 4.11:1，低于 AA 4.5。所有「白字填充按钮」统一用 `--s-brand-btn`（`#0f6ae8` / hover `#1a72ea` / active `#0958d9`）；`--brand` 本体只保留给焦点环、进度条填充、1px 描边、分类标签等**非白字压色**场景。

---

## 14. 交付自检（视觉侧）

- [ ] 1440×900：4 列、卡片无裁切、rail 与 stage 不重叠、标题不压 rail（右 padding 76px 生效）。
- [ ] 375×812：2 列、chips 可横滑且右端有渐隐、`--nav-h:56px` 生效、刷流 stage 375×666.7。
- [ ] 768×1024：3 列回落 2 列正常（939 断点）。
- [ ] **812×375 横屏**：rail 出 stage 在右侧黑场（x≈523–559）、stage 201.9×359、底部标题单行、返回按钮 32px、无任何元素越界（§10.14）。
- [ ] 深色主题：`--brand-ink` 用于所有品牌色文字（不是 `--brand`）；骨架底色跟随；渐隐遮罩用 `var(--bg)`。
- [ ] 刷流层：任意素材（4:3、1:1、16:9）都不变形、不裁切、按钮位置不变。
- [ ] **白底素材专项**：拿一条纯白/高亮画面，检查 rail 图标（≥3:1）、rail 标签胶囊（≥4.5:1）、底部标题与分类胶囊、进度条轨道是否可辨；再检查 hover 时按钮**不消失**（veil 叠加而非替换底色）。
- [ ] 队列结束条只在 `sequence` 末条 / `stop` 结束时出现；`loopSingle` 不出现（§15.2）。
- [ ] 错误 / 超时卡片共用一套样式，主按钮白底、次按钮描边；出现时 `.center-ind` 隐藏（§10.12）。
- [ ] iOS 声音气泡：3s 自动消失、点一下即消失、不遮挡返回按钮、`<360px` 文案缩短（§10.13）。
- [ ] 收藏红只出现在"已收藏"，未收藏态无任何红色像素。
- [ ] 所有数字使用 `tabular-nums`（切条时 `3/42` 不左右跳）。
- [ ] 键盘 tab 一圈，焦点环在浅色/深色/刷流三种环境下均可见（对比度 ≥ 3:1）；浮层打开时焦点先进浮层（§10.10）。
- [ ] §15 的四个补充件与前面小节比对：数值以 §15 为准（结束条按钮组、错误卡重试配色、气泡方位均已在此定稿）。

---

## 15. 补充稿（横屏降级 / ended / error / iOS 声音气泡）

> **本节为最终版**。§10.11（早期"居中卡片"方案）已整节删除，不再保留作废原文 —— 它曾造成 3 次错误交付。本节与 §10.12–§10.14 同源，但凡有出入以本节为准。
> 本节新增的 token 统一加在 `.stream` 作用域内，不新增全局变量。

```css
/* 本节新增 / 复用的 .stream 内部 token（与 §2.1 不冲突，.46 玻璃底沿用 §2.1 的修正值） */
.stream{
  --s-card-bg: rgba(0,0,0,.72);
  --s-card-border: rgba(255,255,255,.12);
  --s-shadow-card: 0 12px 32px rgba(0,0,0,.55);
  --s-glass: rgba(0,0,0,.46);        /* 沿用 §2.1；白底素材上图标 3.47:1 */
  --s-glass-label: rgba(0,0,0,.58);  /* 白底素材上文字 5.32:1 */
  --s-veil: rgba(0,0,0,.14);         /* 暗色 veil，见 §2.1 说明：叠白会让白底素材降到 2.65:1 */
  /* --s-brand-btn / -hover / -active 定义在 §2.1 的 :root 里（全站白字填充按钮共用），
     这里不再重复声明，避免刷流层与目录页出现两个按钮蓝。 */
  /* 本节不设 --s-warn：刷流层只有一个强调色 --s-fav，错误态图标用 --s-text-1 白色，
     语义由文案 + 白底「重试」承担。目录页的 --warn / --err 不受影响（不同层）。 */
  --s-meta-h: 70px;                  /* 移动端信息栏高度，用于结束条锚定 */
}
```

### 15.1 横屏降级（812×375）

**结论：既不下沉、也不水平排布 —— rail 整体搬到 stage 外面的右侧黑场。**
理由：下沉到 `bottom:96px` 必然压标题（4 项 276px 压在 359px 高的 stage 里，而信息栏刚性占 56–70px，重叠 56px 以上）；水平排布则会横跨画面底部，同样压信息栏，且与进度条争夺 14px 命中区。横屏时 stage 只有 **201.9px 宽**，左右各有 **305px 纯黑边**本来就空着，把操作组移出去是唯一零遮挡解。

```css
@media (max-height: 480px) and (orientation: landscape){
  :root{ --stage-gutter: 8px; }              /* stage → 201.9 × 359 */

  /* ---- rail：移出 stage ---- */
  .rail{
    left: calc(100% + 16px);
    right: auto;
    top: 50%;
    transform: translateY(-50%);
    gap: 10px;                               /* 项间距 18 → 10 */
  }
  .rail-btn{ width: 36px; height: 36px; }    /* 按钮直径 44 → 36 */
  .rail-btn svg{ width: 20px; height: 20px; }/* 图标 24 → 20 */
  .rail-label{ height: 16px; padding: 0 4px; } /* 字号仍 11px，不破阶梯 */

  /* ---- 底部信息栏：右 padding 从 76 收到 12，标题拿回完整宽度 ---- */
  .meta{
    padding: 0 var(--sp-3) calc(var(--sp-2) + env(safe-area-inset-bottom)) var(--sp-3);
    gap: var(--sp-1);
  }
  .meta-title{
    font: 600 var(--fs-13)/18px var(--font-sans);
    -webkit-line-clamp: 1;                   /* 单行 */
  }
  .meta-pill{ height: 18px; padding: 0 6px; font: 500 11px/18px var(--font-sans); }
  .meta-pos{ font: 500 11px/18px var(--font-sans); }

  /* ---- 返回 ---- */
  .btn-back{ width: 32px; height: 32px; top: 6px; left: 6px; }
  .btn-back svg{ width: 20px; height: 20px; }

  /* ---- 中央指示 / 遮罩 ---- */
  .center-ind-dot{ width: 56px; height: 56px; }
  .center-ind-dot svg{ width: 28px; height: 28px; }
  .scrim-top{ height: 72px; }
  .scrim-bottom{ height: 140px; }

  /* ---- 进度条：位置不变，命中区收窄防误触 ---- */
  .progress{ height: 12px; }
}
```

**进度条与信息栏位置（不变项）**：进度条仍然贴在 stage 底边（`bottom:0`），视觉 3px / hover 5px，命中区 14→12px；信息栏仍然贴 stage 底（`bottom:0`，`padding-bottom: 8px + safe`），只是右侧让位取消。

**核算（812×375，stage 居中 → 左 305 / 右 305）**

| 项 | 计算 | 结果 |
|---|---|---|
| stage | `avail = 375 − 8×2 = 359`；`width = min(812, 359×9/16)` | `201.9 × 359` |
| rail 垂直 | 4 × (36 + 4 + 16) + 3 × 10 = 224 + 30 | **254px**，居中占 y 52–306 |
| rail 水平 | stage 右缘 507 + 16 = 523 | x 523–559，离屏右侧 253px |
| 信息栏 | `8 + 18(标题) + 4 + 18(胶囊行) + 8` | 56px，占 y 303–359，**x 12–190** |
| 重叠 | rail x ≥ 523，信息栏 x ≤ 190 | **零重叠**（不同 x 区间，视觉上也完全不挨着） |

**禁止**：横屏下 `transform: scale()` 缩放 stage 塞 rail（画面变糊）；横屏下隐藏 rail 或收进"更多"菜单（需求 §3 要求 4 个按钮常驻）。

**事件绑定必须分层（否则横屏点按钮会先暂停，ux-spec H14）**：切条手势绑 `.stream-outer`（要覆盖左右黑边），**点画面暂停只能绑 `.stream-stage`**。rail 出 stage 后落在 `.stream-outer` 的范围内，若暂停也绑在 outer 上，点收藏 = 先触发暂停再触发收藏。

### 15.2 ended 结束条（重播 / 回到第一条）

**位置**：**底部信息栏正上方**，且不是绝对定位 —— 它是 `.meta` 的**第一个 flex 子元素**，由 flex 布局自动托在标题上方（`.meta` 是 `column` 排列）。这样信息栏因标题两行而变高时，结束条会自己往上走，**永远不会压标题**（用 `bottom: 82px` 这种硬编码必踩坑：标题 1 行时留空、2 行时重叠）。

**出现条件**：`sequence` 模式播到队列末条 `ended` **或** `stop` 模式 `ended`。`loopSingle` 不出现。

```css
/* DOM：.meta > .ended-bar（首个）+ .meta-title + .meta-row */
.ended-hint{
  font: 500 var(--fs-12)/18px var(--font-sans);
  color: var(--s-text-3);
  text-shadow: var(--s-text-shadow);
  display: none;                     /* 与 .ended-bar 同时出现 */
}
.ended-bar{
  display: none;
  align-self: flex-start;            /* 不拉伸，宽度贴合内容 */
  align-items: center;
  gap: var(--sp-2);                  /* 8 */
  height: 48px;                      /* 8 + 32 + 8 */
  padding: 8px;
  border-radius: var(--r-xl);        /* 16 */
  background: var(--s-card-bg);      /* rgba(0,0,0,.72) */
  border: 1px solid var(--s-card-border);
  -webkit-backdrop-filter: blur(14px); backdrop-filter: blur(14px);
  opacity: 0; transform: translateY(8px);
  transition: opacity var(--dur-3) var(--ease-out),
              transform var(--dur-3) var(--ease-out);
  pointer-events: auto;
}
.meta.is-ended .ended-hint,
.meta.is-ended .ended-bar{ display: flex; }
.meta.is-ended .ended-hint{ display: block; margin-bottom: var(--sp-1); }
.meta.is-ended .ended-bar{ opacity: 1; transform: translateY(0); }

/* 条内按钮：高 32，比错误卡按钮（36）小一档 —— 条是"轻量提示"，卡是"阻断态" */
.eb-btn{
  height: 32px; padding: 0 var(--sp-3);
  border-radius: var(--r-full);
  display: inline-flex; align-items: center; gap: 4px;
  font: 600 var(--fs-13)/32px var(--font-sans);
  border: 1px solid transparent;
  transition: background var(--dur-2) var(--ease-out);
  white-space: nowrap;
}
.eb-btn svg{ width: 16px; height: 16px; }
/* 主：重播（白底黑字，17:1） */
.eb-btn--primary{ background: #ffffff; color: #0f1319; }
.eb-btn--primary:hover{ background: rgba(255,255,255,.88); }
/* 次：回到第一条（描边透明） */
.eb-btn--ghost{ background: transparent; border-color: rgba(255,255,255,.28); color: #ffffff; }
.eb-btn--ghost:hover{ background: rgba(255,255,255,.10); }
```

| 项 | 值 |
|---|---|
| 说明文字 | **按是否末条分两句**（同一个 `.ended-hint` 元素，靠 `data-last` 切文案，CSS 不动）：<br>`data-last="true"` → 「已看完本队列」<br>`data-last="false"`（`stop` 模式停在队列中间）→ 「这条播完了」<br>样式统一 `--fs-12/500` `--s-text-3`，在条上方 4px。<br>**禁止两种情况都用「已看完本队列」**：`stop` 停在第 20/42 条时说"已看完本队列"是谎报，用户会以为后面 22 条丢了 |
| 条尺寸 | 高 **48**（内 32 按钮 + 上下 8）/ 圆角 **16** / 底色 `rgba(0,0,0,.72)` + `blur(14)` / 边框 `rgba(255,255,255,.12)` |
| 条宽 | `align-self: flex-start`，内容贴合，**不要在 CSS 里写死宽度**。375 下按内容计算 = `8 + 70 + 8 + 109 + 8` ≈ **203px**（条 padding 8×2 +「重播」12+16+4+26+12=70 + gap 8 +「回到第一条」12+16+4+65+12=109），可用宽 267px（375 − 32 gutter − 76 rail 让位），**不占满整行** |
| 按钮高 | **32px**，`--r-full`，padding `0 12`，字号 **13px / 600** |
| 主按钮 | 「重播」白底 `#ffffff` / 字 `#0f1319`，图标 `retry` 16px（重播当前这条） |
| 次按钮 | 「回到第一条」描边 `rgba(255,255,255,.28)` / 字 `#fff` / 透明底，图标 `play` 16px（索引归 0 并播放） |
| 按钮间距 | **8px** |
| 入场 | 条 + 说明文字同时 `opacity 0→1`、`translateY 8px→0`，`--dur-3`(260ms) `--ease-out` |
| 出场 | `--dur-2`(180ms)，`translateY(0→4px)`，不反向（反向会显得"退回去"） |
| 出现时机 | `ended` 后延迟 **240ms**（让最后一帧先稳住，不做"立刻弹条"） |
| 常驻 | 常驻直到用户操作，不自动消失 |
| 移动端宽度 | 375 下条宽 ≈203px（算法见上），`max-width: 100%`，**不写死**；`<360px` 时「回到第一条」文案改「回第一条」（缩短 13px，保持单行） |

**禁止**：不要把它做成覆盖画面的中央卡片（会遮住末帧，用户会以为播放器坏了）；不要用 `position:absolute; bottom:82px` 硬编码（标题换行即重叠）。

### 15.3 error 错误卡

**位置**：stage 中央（`left:50% top:50%`），错误是阻断态，必须占据视觉重心。出现时**隐藏 `.center-ind`**，但**保留 rail 与底部信息栏**（用户仍可收藏 / 复制 / 切播放模式）。

```css
.err-card{
  position: absolute; left: 50%; top: 50%;
  transform: translate(-50%, calc(-50% + 8px));
  width: min(300px, 78%);
  padding: var(--sp-5);                       /* 22 */
  border-radius: var(--r-xl);                 /* 16 */
  background: var(--s-card-bg);               /* rgba(0,0,0,.72) */
  border: 1px solid var(--s-card-border);     /* rgba(255,255,255,.12) */
  -webkit-backdrop-filter: blur(16px); backdrop-filter: blur(16px);
  box-shadow: var(--s-shadow-card);           /* 0 12px 32px rgba(0,0,0,.55) */
  display: flex; flex-direction: column; align-items: center;
  text-align: center; gap: var(--sp-3);       /* 12 */
  z-index: 6;
  opacity: 0;
  transition: opacity var(--dur-3) var(--ease-out),
              transform var(--dur-3) var(--ease-out);
}
.err-card.is-on{ opacity: 1; transform: translate(-50%, -50%); }

.err-icon{ width: 28px; height: 28px; color: var(--s-text-1); }   /* #ffffff — 不用橙，见 §15.1 说明 */
.err-title{
  font: 600 var(--fs-15)/24px var(--font-sans);
  color: var(--s-text-1); text-shadow: var(--s-text-shadow);
}
.err-sub{
  font: 400 var(--fs-12)/18px var(--font-sans);
  color: var(--s-text-3);
  font-variant-numeric: tabular-nums;
}
.err-actions{ width: 100%; display: flex; flex-direction: column; gap: var(--sp-2); margin-top: var(--sp-1); }

.err-btn{
  width: 100%; height: 36px;
  border-radius: var(--r-full);
  border: 1px solid transparent;
  display: inline-flex; align-items: center; justify-content: center; gap: 4px;
  font: 600 var(--fs-13)/34px var(--font-sans);
  transition: background var(--dur-2) var(--ease-out), opacity var(--dur-2);
}
.err-btn svg{ width: 16px; height: 16px; }

/* 主：重试 = 品牌色填充 */
.err-btn--retry{ background: var(--s-brand-btn); color: #ffffff; }        /* 白字 4.94:1 */
.err-btn--retry:hover{ background: var(--s-brand-btn-hover); }          /* 白字 4.53:1 */
.err-btn--retry:active{ background: var(--s-brand-btn-active); }        /* 白字 6.16:1 */
.err-btn--retry[disabled]{ opacity: .6; cursor: default; }

/* 次：跳过 = 描边 */
.err-btn--skip{ background: transparent; border-color: rgba(255,255,255,.28); color: #ffffff; font-weight: 500; }
.err-btn--skip:hover{ background: rgba(255,255,255,.10); }
```

| 项 | 值 |
|---|---|
| 卡片 | 宽 `min(300px, 78%)` / 内边距 **22** / 圆角 **16** / 底色 `rgba(0,0,0,.72)` + `blur(16)` / 边框 `rgba(255,255,255,.12)` / 阴影 `0 12px 32px rgba(0,0,0,.55)` |
| 图标 | `retry` **28px**，**`#ffffff`**（`--s-text-1`），无底色。**不用橙色/暖色**：刷流层只有一个强调色（`--s-fav`），错误语义由文案 + 白底「重试」承担 |
| 主文案 | 「这条视频加载失败了」`--fs-15 / 24px / 600` `#ffffff` |
| 副文案 | 中文一句话：「文件格式不支持」/「网络中断」`--fs-12 / 18px / 400` `rgba(255,255,255,.60)`。**不露技术错误码**（技术码挂卡片 `data-err` 属性，开发者 F12 可取）。文案由 ux-spec §7.2 定，视觉只负责样式 |
| 重试按钮 | 高 **36** / 满宽 / `--r-full` / 填充 **`--s-brand-btn` `#0f6ae8`** / 白字 `13px/600`（4.94:1）/ 图标 `retry` 16px / hover `--s-brand-btn-hover` `#1a72ea`（4.53:1）/ active `--s-brand-btn-active` `#0958d9`（6.16:1） |
| 跳过按钮 | 高 **36** / 满宽 / 透明 / 边框 `rgba(255,255,255,.28)` / 白字 `13px/500` / hover 底 `rgba(255,255,255,.10)` |
| 按钮间距 | **8px**，竖排，重试在上 |
| 出场 | `--dur-2` |
| 加载中 | 重试按钮文字换「重试中」，图标换 14px 旋转环，`[disabled]` `opacity:.6` |
| 超时变体 | 同结构同尺寸：主文案「网速有点慢，这条还没加载出来」/ 副文案「已等待 15 秒」/ 主按钮「再等等」/ 次按钮「跳过这条」 |

**对比度说明**：白字压 `--s-brand-btn` `#0f6ae8` = **4.94:1**，达 AA。（`#1677ff` + `#fff` 只有 4.11:1，已全站弃用白字，见 §13 第 13 条与 §5.3 导航主按钮 —— 两者共用同一组 token，全站只有一枚"按钮蓝"。）

### 15.4 iOS 声音气泡

**触发**：iOS 上静音自动播放成功后 800ms 出现；3s 后自动消失；点气泡或点音量按钮立即消失；**只本次会话记忆一次**（不写 localStorage，否则用户清缓存前永远唤不醒）。

**位置：音量按钮左侧，不是上方。**
原因（已核算）：rail 是竖排，音量是**第 4 项（最下）**，其正上方 18px 处就是「复制」按钮的**文字标签**（标签占 y −18…−2，相对音量按钮顶部）。气泡高 30 + 间距 8 → 必占 y −38…−8，与「复制」标签重叠 **10px**。所以唯一干净方位是**左侧**，箭头改指右。

```css
/* DOM：.rail-item（音量项）> .sound-tip + .rail-btn + .rail-label */
.sound-tip{
  position: absolute;
  right: calc(100% + 10px);          /* 贴在 44px 按钮左边缘外 10px */
  top: 50%;                          /* 与按钮圆心对齐（不含标签） */
  transform: translate(6px, -50%);
  display: inline-flex; align-items: center;
  padding: 6px 10px;                 /* → 高 30px */
  border-radius: var(--r-sm);        /* 8 */
  background: rgba(0,0,0,.72);
  -webkit-backdrop-filter: blur(8px); backdrop-filter: blur(8px);
  border: 1px solid var(--s-card-border);
  color: var(--s-text-1);
  font: 500 var(--fs-12)/18px var(--font-sans);
  white-space: nowrap;
  box-shadow: var(--s-shadow-btn);
  opacity: 0; pointer-events: none;
  transition: opacity var(--dur-3) var(--ease-out),
              transform var(--dur-3) var(--ease-out);
  z-index: 5;
}
.sound-tip.is-on{ opacity: 1; transform: translate(0, -50%); pointer-events: auto; cursor: pointer; }

/* 箭头：6px 方块旋转 45°（对角线 ≈ 8.5px），压在气泡右边缘 */
.sound-tip::after{
  content: "";
  position: absolute;
  right: -4px;                       /* 6/2 露出偏移 */
  top: 50%;
  width: 6px; height: 6px;
  margin-top: -3px;
  background: rgba(0,0,0,.72);
  border-right: 1px solid var(--s-card-border);
  border-bottom: 1px solid var(--s-card-border);
  transform: rotate(-45deg);
  border-radius: 0 0 1px 0;
}
```

| 项 | 值 |
|---|---|
| 文案 | 「轻点喇叭，开启声音」（固定，8 字 + 标点） |
| 方位 | 音量按钮**左侧** 10px，垂直与按钮圆心对齐（`top:50%` 相对按钮，不含标签） |
| 尺寸 | padding `6px 10px` → 高 **30px**；圆角 **8px**；字 **12px/500 / 18px 行高** |
| 背景 | `rgba(0,0,0,.72)` + `blur(8px)` + 边框 `rgba(255,255,255,.12)` + 阴影 `0 2px 10px rgba(0,0,0,.45)` |
| 文字色 | `#ffffff` |
| 箭头 | `::after` 6×6 方块 `rotate(-45deg)`，带右/下 1px 边框（与卡边同色），`right:-4px; margin-top:-3px` |
| 入场 | `opacity 0→1` + `translateX(6px→0)`，`--dur-3`(260ms) `--ease-out`，延迟 800ms |
| 出场 | `opacity 1→0` + `translateX(0→4px)`，`--dur-2`(180ms) |
| 常驻时长 | 3000ms |
| 退出条件 | 点击气泡 / 点击音量按钮 / 切条 / 退出刷流 → 立即 `--dur-2` 淡出 |
| 命中区 | 整块可点（`pointer-events:auto`），点击等效于点音量按钮 |
| 无障碍 | `role="status" aria-live="polite"`，不加 `aria-label` |
| 375 视口核算 | 气泡宽 ≈ 132（文字 96 + padding 20 + 箭头余量 16），右缘 = 321 − 10 = 311? 实际：rail `right:10` + 按钮 44 → 按钮左缘 x = 375−10−44 = 321；气泡右缘 = 321 − 10 = 311，左缘 = 311 − 132 = 179 → **不与返回按钮（x 8–48）相交** |
| 横屏外挂时 | rail 在 stage 右侧黑场，气泡继续往左伸入 stage 画面区，仍不与返回按钮相交（stage 右缘 507 − 178 = 329 > 48），无需单独适配 |

---

## 16. §15 验收补充（追加到 §14 之后一起跑）

- [ ] 横屏 812×375：rail 完全在 stage 外（x 523–559），信息栏右 padding 12，标题单行不截断，4 个按钮全部可点且不重叠。
- [ ] 结束条：`sequence` 末条 + `stop` 播完都出现；信息栏标题变两行时结束条自动上移、**不压标题**（flex 托举，非绝对定位）。
- [ ] 结束条按钮：重播白底、回到第一条描边；375 下整条宽 ≈203px 不换行、不占满整行（**CSS 不写死宽度**，靠 `align-self:flex-start` 内容贴合）。
- [ ] 错误卡：`#0f6ae8`（`--s-brand-btn`）重试 + 描边跳过；出现时 `.center-ind` 已隐藏、rail 与信息栏仍在；重试 loading 态 `opacity:.6` 且不可重复点。
- [ ] **白字按钮 token 专项**：全局搜索 `background: var(--brand)`，除焦点环/描边/进度条外应**零命中**；导航主按钮与错误卡重试必须是同一枚 `#0f6ae8`。
- [ ] iOS 气泡：出现在音量按钮**左侧**（不是上方），箭头朝右贴住按钮；3s 自动消失；点一下即消失；375 下左缘 x≈179，不碰返回按钮。
- [ ] 本节所有新增颜色只作用于刷流层（`.stream` 作用域），切浅色/深色主题时这些元素零变化。

---

## 17. 组件状态矩阵（回归对照表）

> 编号说明：主理人原定本节为 §15，因 §15/§16 已被补充稿占用，顺延为 **§17**，内容按原要求。
> **读表约定**：每行格式为 `底色 / 边框 / 图标色 / 文字色 / transform`；`—` 表示该组件无此元素。
> 所有「合成底色」均为**实测计算值**（`--s-glass` 为 `rgba(0,0,0,.46)`，叠在素材上后的实际显示色），括号内为该底色下的文字/图标对比度。实现方按合成色肉眼比对即可，不必自己算 alpha。
> 共 **69 格**：目录页 33（按钮组 19 + 卡片/收藏/搜索 14）+ 刷流 rail 16（共通 12 + 激活 4）+ 浮层 20（结束条 8 + 错误卡 10 + 声音气泡 2）。

### 17.1 目录页 · 按钮组（19 格）

| 组件 | 状态 | 底色 | 边框 | 图标色 | 文字色 | transform / 其他 |
|---|---|---|---|---|---|---|
| 普通按钮（次要/描边） | 默认 | `#ffffff` | `1px #e3ebf6` | `#4a5a70` | `#0e1726` | 无 |
| 普通按钮 | hover | `#f2f6fd` | `1px #cbdaf0` | `#0e1726` | `#0e1726` | 无 |
| 普通按钮 | active | `#e8f1ff` | `1px #b9d6ff` | `#0958d9` | `#0958d9` | 无 |
| 普通按钮 | focus-visible | 同默认 | 同默认 | 同默认 | 同默认 | `outline:2px solid #1677ff; outline-offset:2px` |
| 普通按钮 | 禁用 | `#f7faff` | `1px #e3ebf6` | `#97a5b8` | `#97a5b8` | 无；`cursor:not-allowed` |
| 主按钮（刷视频） | 默认 | `#0f6ae8` `--s-brand-btn` | `1px transparent` | `#ffffff` | `#ffffff`（4.94:1） | 无；`shadow 0 2px 6px rgba(15,106,232,.24)` |
| 主按钮 | hover | `#1a72ea` `--s-brand-btn-hover` | `1px transparent` | `#ffffff` | `#ffffff`（4.53:1） | `translateY(-1px)`；`shadow 0 4px 12px rgba(15,106,232,.30)` |
| 主按钮 | active | `#0958d9` `--s-brand-btn-active` | `1px transparent` | `#ffffff` | `#ffffff`（6.16:1） | `translateY(0)`；shadow 回落 `0 2px 6px` |
| 主按钮 | focus-visible | 同默认 | 同默认 | 同默认 | 同默认 | `shadow 0 0 0 3px rgba(22,119,255,.28)`（环用 `--brand-ring`，不是按钮色） |
| 主按钮 | 禁用 | `#f2f6fd` | `1px #e3ebf6` | `#97a5b8` | `#97a5b8` | 无位移；shadow `none` |
| 图标按钮（主题/清空） | 默认 | `transparent` | `1px transparent` | `#4a5a70` | — | 无 |
| 图标按钮 | hover | `#f2f6fd` | `1px transparent` | `#0e1726` | — | 无 |
| 图标按钮 | active | `#e8f1ff` | `1px transparent` | `#0958d9` | — | 无 |
| 图标按钮 | focus-visible | 同默认 | 同默认 | 同默认 | — | `outline:2px solid #1677ff; offset:2px` |
| 图标按钮 | 禁用 | `transparent` | `1px transparent` | `#97a5b8` | — | 无；`cursor:not-allowed` |
| 折叠按钮（收起/展开） | 默认 | `transparent` | `1px transparent` | `#63748a` | `#63748a` | 无 |
| 折叠按钮 | hover | `#f2f6fd` | `1px transparent` | `#0e1726` | `#0e1726` | 无 |
| 折叠按钮 | 折叠态 | `transparent` | `1px transparent` | `#63748a` | `#63748a` | chevron `rotate(-90deg)`，`--dur-3` |
| 折叠按钮 | focus-visible | 同默认 | 同默认 | 同默认 | 同默认 | `outline:2px solid #1677ff; offset:2px` |

### 17.2 目录页 · 卡片 / 收藏 / 搜索（14 格）

| 组件 | 状态 | 底色 | 边框 | 图标色 | 文字色 | transform / 其他 |
|---|---|---|---|---|---|---|
| 视频卡片 | 默认 | `#ffffff` | `1px #e3ebf6` | — | `#0e1726` | 无；shadow `none` |
| 视频卡片 | hover | `#ffffff` | `1px #cbdaf0` | — | `#0e1726` | `translateY(-2px)`；`shadow 0 8px 22px rgba(16,30,54,.10)`；封面 `img scale(1.03)` |
| 视频卡片 | active | `#ffffff` | `1px #cbdaf0` | — | `#0e1726` | `translateY(0)`；`shadow 0 1px 2px rgba(16,30,54,.06)` |
| 视频卡片 | focus-visible | 同默认 | 同默认 | — | 同默认 | `outline:2px solid #1677ff; offset:2px` |
| 视频卡片 | 封面加载失败 | 封面区 `#eef3fa` | 同默认 | retry `#97a5b8` | 同默认 | 无；不显示破图 |
| 视频卡片 | 已收藏 | `#ffffff` | `1px #e3ebf6` | — | 同默认 | **卡片本体零变化**，只有收藏按钮变；严禁给卡描红边 |
| 收藏按钮（卡片内） | 空心默认 | `rgba(12,20,32,.46)`+`blur(6)` | `none` | `#ffffff` 空心 | — | 无 |
| 收藏按钮 | hover（空心→预览） | `rgba(12,20,32,.68)` | `none` | `#ff2d55` 实心 | — | `scale(1.06)` |
| 收藏按钮 | 已收藏 | `#ffffff` | `none` | `#ff2d55` 实心 | — | 切入时 `1 → 1.14 → 1`，240ms `--ease-pop` |
| 收藏按钮 | focus-visible | 同当前态 | 同当前态 | 同当前态 | — | `outline:2px solid #ffffff; offset:2px` |
| 搜索框 | 默认 | `#f7faff` | `1px #e3ebf6` | 左图标 `#63748a` | `#0e1726`，占位 `#97a5b8` | 无 |
| 搜索框 | focus | `#ffffff` | `1px #1677ff` | `#1677ff` | `#0e1726` | `shadow 0 0 0 3px rgba(22,119,255,.28)` |
| 搜索框 | 有值 | 同当前态 | 同当前态 | 清空按钮 `#63748a`，hover 底 `#f2f6fd` | 同当前态 | 清空按钮 18×18，图标 12px |
| 搜索框 | 禁用 | `#f7faff` | `1px #e3ebf6` | `#97a5b8` | `#97a5b8` | `opacity:.5`；`cursor:not-allowed` |

### 17.3 刷流 rail · 共通四态 × 三种素材（12 格）

三种素材合成底色（`--s-glass` = `rgba(0,0,0,.46)`，hover 再叠暗 `.14`，active 叠暗 `.24`；标签胶囊 `rgba(0,0,0,.58)`）：

| 状态 | 素材 | 按钮合成底色 | 边框 | 图标色 | 标签胶囊底色 → 文字色 | transform | 对比度 |
|---|---|---|---|---|---|---|---|
| 默认 | 黑底 `#000` | `#000000` | `1px rgba(255,255,255,.10)` | `#ffffff` | `#000000` → `#ffffff` | 无 | 21:1 / 21:1 |
| 默认 | 白底 `#fff` | `#8A8A8A` | 同上 | `#ffffff` | `#6B6B6B` → `#ffffff` | 无 | 3.47:1 / 5.32:1 |
| 默认 | 灰底 `#808080` | `#454545` | 同上 | `#ffffff` | `#363636` → `#ffffff` | 无 | 9.59:1 / 12.1:1 |
| hover | 黑底 `#000` | `#000000`（**肉眼无变化，正常**） | `1px rgba(255,255,255,.28)` | `#ffffff` | `#000000` → `#ffffff` | `scale(1.06)` | 21:1 |
| hover | 白底 `#fff` | `#767676` | `1px rgba(255,255,255,.28)` | `#ffffff` | `#6B6B6B` → `#ffffff` | `scale(1.06)` | 4.52:1 / 5.32:1 |
| hover | 灰底 `#808080` | `#3B3B3B` | 同上 | `#ffffff` | `#363636` → `#ffffff` | `scale(1.06)` | 11.2:1 |
| active | 黑底 `#000` | `#000000` | `1px rgba(255,255,255,.34)` | `#ffffff` | `#000000` → `#ffffff` | `scale(.98)` | 21:1 |
| active | 白底 `#fff` | `#696969` | `1px rgba(255,255,255,.34)` | `#ffffff` | `#6B6B6B` → `#ffffff` | `scale(.98)` | 5.52:1 |
| active | 灰底 `#808080` | `#353535` | 同上 | `#ffffff` | `#363636` → `#ffffff` | `scale(.98)` | 12.4:1 |
| 禁用 | 黑底 `#000` | `#000000` | `1px rgba(255,255,255,.10)` | `rgba(255,255,255,.42)` | `#000000` → `rgba(255,255,255,.42)` | `none` | 豁免 |
| 禁用 | 白底 `#fff` | `#8A8A8A` | 同上 | `rgba(255,255,255,.42)` | `#6B6B6B` → `rgba(255,255,255,.42)` | `none` | 豁免 |
| 禁用 | 灰底 `#808080` | `#454545` | 同上 | `rgba(255,255,255,.42)` | `#363636` → `rgba(255,255,255,.42)` | `none` | 豁免 |

**hover 必须用 `background-image` 叠暗 veil，不许改 `background-color`、更不许叠白色**：
```css
.rail-btn{ background-color: var(--s-glass); background-image: none; }
.rail-btn:hover{
  background-image: linear-gradient(var(--s-glass-veil), var(--s-glass-veil)); /* rgba(0,0,0,.14) */
  border-color: rgba(255,255,255,.28);   /* 黑底素材上唯一可见的 hover 反馈 */
  transform: scale(1.06);
}
```
- 替换底色 → 白底素材上按钮**整个消失**。
- 叠白色 veil → 白底素材合成色升到 `#9F9F9F`，图标对比度**掉到 2.65:1**（比默认态更差）。
- 叠暗 veil → 白底反而升到 `#767676` / 4.52:1，黑底保持 `#000`（靠 border + scale 给反馈）。三素材全过。
- 禁用态豁免对比度（WCAG 1.4.3 例外），但**必须保留 `cursor:not-allowed`** 且不响应 hover 位移。

### 17.4 刷流 rail · 四项激活态（4 格）

默认/hover/active/禁用 四态的**色值四项完全相同**（只有图标形状不同），差异只出现在"激活"：

| # | 按钮 | 激活条件 | 底色 | 边框 | 图标色 | 标签文字 | 其他 |
|---|---|---|---|---|---|---|---|
| 1 | 收藏 | 已收藏 | **`#ffffff`**（三种素材统一，不依赖画面） | `1px #ffffff` | `#ff2d55` 实心 | `#ffffff` 不变 | 切换 `--ease-pop 240ms`，`1→1.18→1` |
| 2 | 循环 | `loopSingle` / `stop` | 同默认（不变） | 同默认 | `#ffffff` | `#ffffff` | 图标右下叠 13×13 白点（`#fff`，`bottom:3px; right:3px`）；`loopSingle` 另在图标中央画数字 `1` |
| 3 | 复制 | 复制成功（1.2s） | 同默认（不变） | 同默认 | `#ffffff`，图标换 `check` | `#ffffff`，文字换「已复制」 | **不用绿色**（`#30d158` 压中灰素材仅 1.71:1）；反馈靠图标换形 + toast |
| 4 | 音量 | 静音中 | 同默认（不变） | 同默认 | `#ffffff`，图标换 `volume-off` | `#ffffff` 不变 | **标签不压暗**（压到 `.60` 会掉到 3.05:1）；`aria-pressed="true"` |

> 收藏的激活态之所以"翻白"：红 `#ff2d55` 压白底 **3.65:1**（达 3:1 图形标准），而压深玻璃 `#8A8A8A` 只有 **1.05:1**（肉眼无变化）。白底本身与白底素材同色，靠红心识别，不影响可用性。
> 循环/复制/音量保持默认底色不变，是为了让"只有收藏会变色"这条规则成立 —— 刷流层全局只有收藏会产生红色像素。

### 17.5 三种浮层（20 格）

**a) 结束条（8 格）** — `.meta` 内首个 flex 子元素，条高 48 / 圆角 16 / 底色 `rgba(0,0,0,.72)` + `blur(14)` / 边框 `rgba(255,255,255,.12)`

| 元素 | 状态 | 底色 | 边框 | 图标色 | 文字色 | transform |
|---|---|---|---|---|---|---|
| 结束条容器 | 隐藏 | 同条设定 | 同条设定 | — | — | `opacity:0; translateY(8px)`；`display:none` |
| 结束条容器 | `is-on` | 同条设定 | 同条设定 | — | — | `opacity:1; translateY(0)`；`--dur-3` |
| 主按钮「重播」 | 默认 | `#ffffff` | `1px transparent` | `#0f1319` | `#0f1319` | 无 |
| 主按钮「重播」 | hover | `rgba(255,255,255,.88)` | `1px transparent` | `#0f1319` | `#0f1319` | 无 |
| 主按钮「重播」 | focus-visible | 同默认 | 同默认 | 同默认 | 同默认 | `outline:2px solid #ffffff; offset:2px` |
| 次按钮「回到第一条」 | 默认 | `transparent` | `1px rgba(255,255,255,.28)` | `#ffffff` | `#ffffff` | 无 |
| 次按钮「回到第一条」 | hover | `rgba(255,255,255,.10)` | `1px rgba(255,255,255,.28)` | `#ffffff` | `#ffffff` | 无 |
| 次按钮「回到第一条」 | focus-visible | 同默认 | 同默认 | 同默认 | 同默认 | `outline:2px solid #ffffff; offset:2px` |

**b) 错误卡（10 格）** — 中央 `min(300px,78%)` / padding 22 / 圆角 16 / `rgba(0,0,0,.72)` + `blur(16)` / 边框 `rgba(255,255,255,.12)`

| 元素 | 状态 | 底色 | 边框 | 图标色 | 文字色 | transform |
|---|---|---|---|---|---|---|
| 错误卡容器 | 隐藏 | 同卡设定 | 同卡设定 | — | — | `opacity:0; translateY(8px)`；`.center-ind` 同时隐藏 |
| 错误卡容器 | `is-on` | 同卡设定 | 同卡设定 | — | — | `opacity:1; translateY(0)`；`--dur-3` |
| 卡内图标 | 静态 | — | — | `#ffffff`（retry 28px） | — | 无 |
| 重试按钮 | 默认 | `#0f6ae8` `--s-brand-btn` | `1px transparent` | `#ffffff` | `#ffffff`（13/600，4.94:1） | 无 |
| 重试按钮 | hover | `#1a72ea` `--s-brand-btn-hover` | `1px transparent` | `#ffffff` | `#ffffff`（4.53:1） | 无 |
| 重试按钮 | active | `#0958d9` `--s-brand-btn-active` | `1px transparent` | `#ffffff` | `#ffffff`（6.16:1） | 无 |
| 重试按钮 | 禁用（重试中） | `#0f6ae8` | `1px transparent` | 旋转环 14px `#ffffff` | `#ffffff` 文字换「重试中」 | `opacity:.6`；`cursor:default`；不可重复点 |
| 跳过按钮 | 默认 | `transparent` | `1px rgba(255,255,255,.28)` | — | `#ffffff`（13/500） | 无 |
| 跳过按钮 | hover | `rgba(255,255,255,.10)` | `1px rgba(255,255,255,.28)` | — | `#ffffff` | 无 |
| 跳过按钮 | focus-visible | 同默认 | 同默认 | — | 同默认 | `outline:2px solid #ffffff; offset:2px` |

**c) 声音气泡（2 格）** — 音量按钮左侧 10px / padding `6px 10px` / 圆角 8 / `rgba(0,0,0,.72)` + `blur(8)`

| 元素 | 状态 | 底色 | 边框 | 图标色 | 文字色 | transform |
|---|---|---|---|---|---|---|
| 声音气泡 | `is-off` | `rgba(0,0,0,.72)` | `1px rgba(255,255,255,.12)` | — | `#ffffff`（12/500） | `opacity:0; translateX(6px)`；`pointer-events:none` |
| 声音气泡 | `is-on` | 同上 | 同上 | — | 同上 | `opacity:1; translateX(0)`；`--dur-3` 入 / `--dur-2` 出；`pointer-events:auto`；3s 后自动转 `is-off` |

### 17.6 深色主题差异（不单独计数，替换 token 即可）

| token | 浅色 | 深色 | 影响格 |
|---|---|---|---|
| `--surface` | `#ffffff` | `#171c24` | 普通按钮、卡片、搜索框 默认底色 |
| `--surface-2` | `#f7faff` | `#1b212b` | 搜索框默认底、禁用底 |
| `--surface-hover` | `#f2f6fd` | `#1e2530` | 全部 hover 底色 |
| `--border` | `#e3ebf6` | `#232b37` | 全部 1px 边框 |
| `--border-strong` | `#cbdaf0` | `#33404f` | 卡片 hover 边框 |
| `--text-1` | `#0e1726` | `#e6edf7` | 全部主文字 |
| `--text-3` | `#63748a` | `#7d8b9e` | 折叠按钮、元信息 |
| `--text-4` | `#97a5b8` | `#5c6879` | 全部禁用/占位 |
| `--brand` | `#1677ff` | `#4d9bff` | **只用于** 焦点环、进度条填充、1px 描边、分类标签、rail 数字 1 —— **不用于白字填充** |
| `--s-brand-btn` | `#0f6ae8` | `#0f6ae8`（**不随主题变**） | 导航主按钮、错误卡重试（白字填充按钮全站唯一值） |
| `--brand-ink` | `#0958d9` | `#7fb8ff` | 普通按钮 active 文字 |
| `--fav` | `#ff2d55` | `#ff4d6d` | 卡片收藏激活 |

深色主题下**白字填充按钮仍用 `--s-brand-btn` `#0f6ae8`**（不覆盖、不跟 `--brand` 变亮，否则白字压 `#4d9bff` 只有 2.99:1）；`--brand` 在深色下变 `#4d9bff` 只影响焦点环与描边，这些是"蓝线压在深底上"，越亮越好。
**刷流层（§17.3–17.5）不受主题影响，切主题零变化。**

### 17.7 最容易做错的 3 格（前端优先自检）

1. **刷流 rail · hover · 白底素材**：`background` 一写就把 `.46` 黑底替换掉了 → 按钮在白底素材上**整个消失**；或者"聪明地"叠白色 veil → 对比度 **2.65:1**，比不 hover 还差。正确写法只有一种：`background-color` 不动 + `background-image` 叠 `rgba(0,0,0,.14)` + `border-color` 提亮。
2. **收藏按钮 · 已收藏**：只把心改红、保留深色玻璃底 → 白底素材上红压 `#8A8A8A` 只有 **1.05:1**，肉眼看不见任何变化，用户会以为没收藏成功。必须**底色翻白 `#ffffff`**（红压白 3.65:1），与卡片收藏按钮同一语法。
3. **刷流 rail · active · 黑底素材**：叠暗 veil 在黑底上**肉眼零变化**，容易被判定为"样式没生效"，然后被"修"成加亮色 → 重新引入第 1 条的 bug。黑底上的按下反馈由 `border-color .34 + scale(.98)` 承担，**这是正确行为，不要改**。


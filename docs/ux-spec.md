# 体验与交互规范 v2 · 竖屏视频站

> 面向对象：前端实现（照此可直接写代码）、视觉（校对动效时长与文案层级）。
> 本文件只定义**行为、状态、参数、文案**。颜色 / 字号 / 间距 / 图标形状一律以 `docs/design-spec.md` 为准，本文出现的视觉数值仅为「容器尺寸 / 位移量 / 时长」这类行为必需参数。
> 所有中文文案为**最终可直接上线**的版本，实现时不得改写为「操作失败请重试」这类机器腔。

---

## 目录

- [0. 全局常量表](#0-全局常量表)
- [1. 刷流状态机](#1-刷流状态机)
- [2. 手势算法](#2-手势算法)
- [3. 滚轮与键盘](#3-滚轮与键盘)
- [4. 队列构建与索引恢复](#4-队列构建与索引恢复)
- [5. 资源生命周期与预加载](#5-资源生命周期与预加载)
- [6. 进度与收藏同步](#6-进度与收藏同步)
- [7. 边界、空状态与全部文案](#7-边界空状态与全部文案)
- [8. 可访问性](#8-可访问性)
- [9. 移动端细节](#9-移动端细节)
- [10. 响应式断点策略](#10-响应式断点策略)
- [11. 关键界面线框要点](#11-关键界面线框要点)
- [12. 高风险交互与降级方案](#12-高风险交互与降级方案)
- [13. 验收场景表](#13-验收场景表)

---

## 0. 全局常量表

实现里集中放一个 `const UX = {...}`，禁止散落魔法数字。

```js
const UX = {
  // 手势（数值与 design-spec §10.9 一致，改一处必须同步两处）
  DAMP: 0.55,              // 跟手阻尼系数（视觉位移 = rawDy * DAMP）
  THRESH_RATIO: 0.18,      // 提交阈值 = 0.18 * H（按**手指原始位移**判定，不是阻尼后位移）
  THRESH_MIN: 96,          // 阈值下限 px（横屏 stage 只有 359 高时兜住）
  FLICK_MIN: 40,           // 甩动判定最小位移 px（阈值之外的"快速一划"逃生通道）
  FLICK_VEL: 0.40,         // 甩动判定速度 px/ms
  EDGE_DAMP: 0.20,         // 边界橡皮筋阻尼
  EDGE_MAX: 32,            // 边界最大位移 px（design-spec §10.9「只允许 32px」）
  AXIS_LOCK: 1.2,          // |dy| > |dx| * AXIS_LOCK 才接管为纵向手势
  EDGE_GUARD: 24,          // 起手点 x < 24px 时让给系统边缘手势

  // 动效（ms）—— 全部对齐 design-spec 的 token，不另造数值
  SETTLE_MS: 420,          // = --dur-4，过阈值切换
  SPRING_MS: 260,          // = --dur-3，未过阈值回弹
  EXIT_MS: 160,            // 退出刷流层 opacity 收尾
  TAP_DELAY: 200,          // 单击/双击区分窗口
  CENTER_ICON_HOLD: 500,   // 播放态 pause 图标停留（design-spec §10.8）
  HINT_HOLD: 2000,         // 「已续播」等轻提示
  COOLDOWN: 420,           // 切换冷却（= SETTLE_MS，手势/wheel/键盘共用）

  // 键盘 / 进度
  SEEK_STEP: 5,            // ←/→ 秒
  POS_WRITE_MS: 4000,      // 进度写盘节流
  POS_MIN: 3,              // 小于 3s 不记进度
  POS_TAIL: 5,             // 距结尾不足 5s 不记进度
  LOAD_TIMEOUT: 15000,     // 加载超时
  RETRY_DELAYS: [0, 800, 2000],

  // wheel
  WHEEL_ACCUM_MS: 120,
  WHEEL_ACCUM_STEP: 60,

  TOAST_MS: 1800            // 统一 toast 时长（不是 2400：读 7 个字刚好；也不到 1600 以下）
};
```

`H` = **播放器可视高度**（`#stage.clientHeight`，不是 `window.innerHeight`）。手势开始时取一次快照并在整个手势内复用，避免中途重排导致阈值漂移。

---

## 1. 刷流状态机

### 1.1 状态定义

| 状态 | 含义 | 画面表现 | video 元素 |
|---|---|---|---|
| `closed` | 刷流层未打开 | 目录页可见，body 可滚动 | 层内 `<video>` 存在但 `src` 为空 |
| `loading` | 当前条目加载中 | 黑底 + 封面图 + 中央 play 图标外圈细旋转环（design-spec §10.8） | `src` 已设，等待 `loadedmetadata`/`canplay` |
| `playing` | 正在播放 | 无遮盖，右侧按钮正常 | `!paused && !ended` |
| `paused` | 用户主动暂停 | 中央播放图标常显 | `paused === true` |
| ended | 播放结束且停住 | 中央重播图标；末条/stop 时**信息栏上方**滑出结束条（延迟 240ms） | 停在末帧，`src` 保留 |
| `error` | 当前条失败 | 中央卡片（stage 正中）；**rail 与底部信息栏保留可交互**；`.center-ind` 隐藏 | `src` 已设（便于重试） |
| `switching` | 切条动画中 | 双帧位移动画 | 旧条 `src` 在动画结束后才释放 |

正交标志位（**不是状态**，不要塞进状态机，否则状态爆炸）：

- `mode ∈ {sequence, loopSingle, stop}` — 播放模式
- `muted: boolean`
- `isScrubbing: boolean` — 进度条拖动中
- `destroying: boolean` — 销毁期间置 true，事件回调直接 return（见 §5）
- `resumeOnVisible: boolean` — 因切后台被动暂停
- `seekable: boolean` — 当前视频是否支持 Range/seek（见 §12）

派生量：`cur = queue[index]`、`hasPrev = index > 0`、`hasNext = index < queue.length - 1`。

### 1.2 主流程（只画主线，异常分支看 1.3 表）

```
[closed]
   | open(queue)                     <- 队列空则停在 closed + toast，不进层
   v
[loading] --canplay--> [playing] --click/空格--> [paused]
   |                      |  ^                      |
   |                      |  +--click/空格----------+
   |                      |
   |                      +--ended--> 按 mode 分支（1.4）
   |                      |             + sequence + 有下一条 -> [switching]
   |                      |             + sequence + 末条     -> [ended]（停末帧）
   |                      |             + loopSingle         -> 回 [playing]（从头）
   |                      |             + stop               -> [ended]（停末帧）
   |                      |
   |                      +--swipeUp/Down--> [switching] --settled--> [loading] --canplay--> [playing]
   |                      |
   |                      +--mediaError--> 重试 x2 --> 仍失败 --> [error]
   |                                                                 |
   v                                                                 +--「重试」--> [loading]
[error] <--15s 超时--------------------------------------------------+
   +--「跳过这条」--> [switching]（等价切下一条）

任意状态 --esc / 返回箭头--> [closed]
   （写进度 -> 销毁 src -> 160ms 淡出 -> 归还焦点 -> 恢复滚动位置）
```

> `switching` 是**动画进行中**的独占态：任何新手势、滚轮、键盘切条在此期间一律忽略。动画 420ms 结束后才进入 `loading`，因此「冷却窗口」与「动画时长」是同一个 420ms，不需要额外留白。

### 1.3 状态迁移表

> 「副作用」列全部是**必须做**的动作，不是建议。

| # | 事件 | 起始态 | 目标态 | 副作用 | 守卫 / 备注 |
|---|---|---|---|---|---|
| E1 | `open(queue, startIndex?)` | `closed` | `loading` | ① 建队列（§4）② 层 `display:flex`，`#app.inert = true` ③ 锁 body 滚动并记录 `savedScrollY` ④ 记录 `opener = document.activeElement` ⑤ 焦点移入层 ⑥ 写 `vh.streamQueueSource`/`Index` ⑦ `loadVideo(index)` | 队列空 → 保持 `closed`，仅 toast（文案 §7.1） |
| E2 | `canplay` / `loadedmetadata` | `loading` | `playing` | ① 清 15s 计时器 ② seek 恢复（§6.2）③ `play()`；若 reject 走 §9.1 ④ 启动下一条 preload（§5.3）⑤ 封面淡出 180ms | 已 `destroying` 则忽略 |
| E3 | `swipeUp` 提交 | `playing` `paused` `ended` | `switching` → `loading` → `playing` | ① 启动位移+淡入动画（§2.4）② 动画结束才执行 `unloadVideo(old)`（§5.1）③ `index++` ④ 立即写 `vh.streamQueueIndex` ⑤ 记 `lastSwitchAt = now` | `hasNext === false` → **不迁移**，toast「没有更多视频了」并回弹。若下一条已预热命中缓存，`canplay` 会紧随 `loadVideo` 触发，用户感知为「直接开播」，`loading` 不可见 |
| E4 | `swipeDown` 提交 | `playing` `paused` `ended` | `switching` → `loading` → `playing` | 同上，`index--` | `hasPrev === false` → toast「已经是第一条了」并回弹 |
| E5 | `ended`（media 事件） | `playing` | 见 §1.4 分支 | 见 §1.4 | 只有真正播放到尾部才触发 |
| E6 | `clickVideo`（单击画面） | `playing` | `paused` | `pause()`；中央 play 三角**常驻**（暂停时必须能看出是暂停）；强制写一次进度 | 反过来 `paused→playing` 时 pause 图标 500ms 后淡出（200ms） |
| E7 | `clickVideo` | `paused` | `playing` | `play()`；写 `resumeOnVisible=false` | — |
| E8 | `clickVideo` | `ended` | `playing` | `currentTime = 0`；`play()`；**结束条收起**（与「重播」按钮同一条路径） | 末条「再看一遍」同路径；收起用 `--dur-2` 180ms 向下 4px 出场 |
| E9 | `clickVideo` | `error` | `error`（等待） | "重试"按钮：文字换「重试中」+ 14px 旋转环 + `opacity .6` 禁用；重置 `attempt = 1`，`loadVideo(index, {keepSrc:true})`；成功 → `playing`，再次失败 → 按钮恢复可点 | 等价「重试」按钮，不是点画面 |
| E10 | `clickVideo` | `loading` | `loading` | 无响应；若已超 15s 显示「跳过这条」 | 不给任何动作反馈，避免误触加倍 |
| E11 | `clickMode` | `playing` `paused` `ended` `loading` `error` | **不变** | ① `mode` 三态循环 ② 写 `vh.playMode` ③ 图标+文字标签更新 ④ `aria-label` 更新 ⑤ toast 文案（§7.3） | `ended` 态切到其他模式**不做任何播放动作**，保持停在末帧；`error` 态切换不重试 |
| E12 | `esc` / 返回箭头 / `close` | 任意非 `closed` | `closed` | ① 停动画定时器 ② 强制写进度（带 §6.1 守卫）③ `unloadVideo` ④ 清手势状态 ⑤ 层 `opacity→0`（160ms）后再 `display:none` ⑥ `#app.inert=false`，解 body 锁，`scrollTo(savedScrollY)` ⑦ 焦点还给 `opener`（不在 DOM 则还给顶部【刷视频】按钮）⑧ 清 toast/hint 定时器 | 退出时**不清** `vh.streamQueueIndex`、`vh.playMode`、`vh.streamQueueSource`。不淡出整层会"闪"、淡出太久会顿，160ms 是视觉稿定的收尾时长 |
| E13 | `document.visibilitychange → hidden` | `playing` | `paused` | `pause()`；`resumeOnVisible = true`；强制写进度 | 不卸载 src（回来要秒续） |
| E14 | `visibilitychange → visible` | `paused` & `resumeOnVisible` | `playing` | `play()`（失败走 §9.1）；`resumeOnVisible=false` | 若因失焦被静音策略拦截，显示「轻点继续播放」 |
| E15 | `mediaError` | `loading` `playing` | `loading`(静默重试) 或 `error` | 见 §5.4：退避 0/800/2000ms，**全程无 toast 无卡片**；耗尽才出卡 | `MEDIA_ERR_SRC_NOT_SUPPORTED` 直接出卡，不重试；出卡后不再自动重试，只能手动点「重试」 |
| E16 | `loadTimeout(15s)` | `loading` | `error` | 变体「超时」：主文案「网速有点慢，这条还没加载出来」+ 副「已等待 15 秒」；隐藏 `.center-ind`；rail 仍可用 | 「再等等」= 回到 `loading` 并重置 15s 计时器（文案不变）；「跳过这条」见 E18 |
| E17 | `seekCommit` | `playing` `paused` `ended` | 原状态；`ended` → `playing` | `video.currentTime = t`；强制写进度；`ended` 态补 `play()` | `seekable === false` 时禁用拖动（§12） |
| E18 | `skip`（跳过这条） | `error` | `switching`（同 E3） | 有下一条：同 E3，切过去；**无下一条且 `mode === 'sequence'`**：清进度 → `ended` → 显示结束条（**不弹 toast**）；**无下一条且 `loopSingle` / `stop`**：保持 `error` + toast「没有更多视频了」 | 不自动跳，必须用户点。末条不该用 toast 说"没有了"，结束条信息量更大 |

### 1.4 `ended` 分支（三种 playMode 的真实行为）

```
ended 触发时：
  writePosGuard(force = true)          // 先落一次进度，再按下面分支清理
  switch (mode) {
    case 'sequence':
      if (hasNext) {
        clearPos(cur.id)               // 看完即清，目录卡片不再显示进度条
        → switching(next)              // 无 toast、无延迟，立即接上下一条
      } else {
        clearPos(cur.id)
        persistIndex(0)                // 关键决策：队列看完后，下次进来从头开始
        → ended                       // 停在末帧，不循环、不自动回第一条
        出结束条（延迟 240ms，见下方「结束条」）
      }
      break
    case 'loopSingle':
      // 不切条、不清 src、不清进度、不出条（自己会循环，没有"结束"这件事）
      video.currentTime = 0
      video.play()
      → playing
      break
    case 'stop':
      clearPos(cur.id)                 // 与 sequence 统一「看完即清」
      → ended                         // 停在末帧
      出结束条（延迟 240ms）：末条时说明文字「已看完本队列」，非末条时「这条播完了」
      break
  }
```

**结束条（形态与位置以 design-spec §15.2 为准，不要做成中央卡片）**

| 项 | 值 | 理由 |
|---|---|---|
| 位置 | **底部信息栏正上方**，是 `.meta` 的**第一个 flex 子元素**（不是绝对定位） | 标题两行时信息栏变高，条会被 flex 自动顶上去，**永远不会压标题**。用 `bottom: 82px` 硬编码必踩坑：标题 1 行留空、2 行重叠 |
| 尺寸 | 高 48（内嵌 **32px** 按钮 + 上下 8，横排 `gap:8` 并排）、圆角 16、`align-self:flex-start` 贴合内容 | 「轻量提示」量级，比错误卡（中央卡片 36px 按钮）小一档。自然宽 **203px** = 8 + 70(重播) + 8(gap) + 109(回到第一条) + 8，375 下可用宽 `375−32(gutter)−76(rail 让位)` = **267px**，放得下。**但不要在 CSS 里写 `width:203px`**：用 `align-self:flex-start` + `max-width:100%` 让内容自己撑开。203 只是给实现方对账用的推导值，写死会在字号回退/系统字体变大时裁字 |
| 按钮 | 主「重播」白底黑字；次「回到第一条」描边透明；间距 8；`<360px` 时「回到第一条」缩成「回第一条」 | 白底=前进，描边=离开，与错误卡同一语法 |
| 出现 | `ended` 后**延迟 240ms**（让末帧先稳住），`--dur-3` 淡入 + 上移 8px | 立刻弹条会把"播完了"和"界面跳出来"混成一件事 |
| 消失 | **常驻不自动消失**，直到用户操作；出场 `--dur-2` 向下 4px（不反向，反向像"退回去"） | 用户可能正在看末帧或读标题 |
| 文案 | 说明文字（条上方 4px，12px，`--s-text-3`）：末条 = 「已看完本队列」；stop 非末条 = 「这条播完了」。同一 `.ended-hint` 元素，CSS 不动，只用 `data-last="true|false"` 切字符串 | **不要**在 stop 非末条时说「已看完本队列」——队列还没看完，是谎报。判据留在规范里：任何把这两种情况"简化"成一句的改动都算回归 |
| `data-last` 怎么来 | **渲染时算 `data-last = (index === queue.length - 1)`**，写进 meta 渲染函数；`ended` 回调只负责"显示条"，不负责"判断该说哪句" | 别在 `ended` 里用「有没有下一条」反推：队列可能在播放途中被搜索/收藏变更（§4.1 重建），反推出来的是"上一刻的队列"，而索引才是唯一事实。渲染时算还能顺带覆盖「单条队列」——`len=1` 时 `0===0` → 「已看完本队列」，正确 |

**「最后一条 + sequence」的真实行为（易被误实现，重点看）：**

1. **不循环、不回第一条、不自动播放任何东西**，画面停在末帧。
2. 停止在末帧 + 延迟 240ms 后，信息栏上方滑出结束条（文案见 §7.2）。**中央保留「重播」图标指示**（`center-ind` 的 play 三角，与暂停态同一个组件），但中央**不出任何卡片**——卡片会盖住末帧，用户会以为播放器坏了。图标和条同时存在是有意的：图标管"现在是什么状态"，条管"接下来能做什么"。
3. `vh.pos.<id>` 被删除，`vh.streamQueueIndex` 被写成 `0`（下次从第一条开始，而不是又停在末条播完状态）。
4. 若用户此时点「重播」→ `currentTime=0` + `play()` + 条收起；点「回到第一条」→ `index = 0` + `switching`，条收起。
5. 若用户此时上滑 → toast「没有更多视频了」，条仍在（不消失）。
6. 若用户在 `ended` 态切到 `loopSingle` → 只换图标与文案，**不重播**（避免用户没看完就被强制带回开头）；条收起，要重播请点画面。
7. **结束条上不设第三个按钮**（退出是导航动作，走左上返回箭头，不占完成态按钮位）。〔禁止实现〕此条是否定式说明：**不要**在结束条里加一个「退出」类按钮。凡是 grep 到"退出刷流"字样的地方，除本条与本行说明外，均属旧版残留。

> **两条独立条件，禁止合并成一个 `ended` 布尔**
>
> | 情形 | 中央图标（状态） | 结束条（可做的动作） | `data-last` |
> |---|---|---|---|
> | `sequence` 中间条 `ended` | 短暂 pause → 立即切下一条 | **不出** | — |
> | `sequence` 末条 `ended` | `play` 常驻 | **出** | `true` |
> | `loopSingle` `ended` | `play` 常驻（自己会循环） | **不出** | — |
> | `stop` 中间条 `ended` | `play` 常驻 | **出** | `false` |
> | `stop` 末条 `ended` | `play` 常驻 | **出** | `true` |
>
> （此表 = design-spec §10.8 图标三态 + §15.2 条出现条件两节合起来看的结果，与两节原文一致，不改视觉稿。）
>
> 合并的两种典型坏结果：① 用同一个布尔控制两处 → `loopSingle` 每循环到结尾闪一次条（第 3 行：图标出、条不出）；② 只在 `sequence` 分支里置 `ended` → 末条只出图标不出条，或 `stop` 模式干脆什么都不出。**把"状态"和"可做的动作"分开存，是这个组件唯一不容易写错的方式。**


---

## 2. 手势算法

> **数值来源**：本节全部动效参数取自 `design-spec.md` §10.9「切条过渡」。视觉改曲线/时长只需改 CSS token，但 `DAMP` / `THRESH_RATIO` / `EDGE_MAX` 这三个数**同时存在于两处**（视觉表 + 本文件 `UX` 常量），改动必须同步，否则动画距离与判定距离会错配。

### 2.1 事件绑定与坐标系

- **绑定在 `.stream-outer`（全屏层），不是 `.stream-stage`**。原因：stage 在手机上上下各有约 72px 黑边（375×812 → stage 375×667，上下各留 72.6），如果只绑 stage，那 145px 的带子是手势死区，用户在那里滑会毫无反应。绑定外层，但**所有位移计算都以 stage 为参照**（帧动画是 stage 的子元素，`overflow:hidden` 保证不越界）。
- `H` 恒等于 `stage.clientHeight`（**不是** `innerHeight`）。375×812 → `H = 667`；1440×900 → `H = 804`；横屏 812×375 → `H = 359`。
- **触摸**：`touchstart / touchmove / touchend`，`{passive:false}`。必须用原生 touch 事件，iOS 上 `pointermove` 无法 `preventDefault` 掉橡皮筋滚动。
- **鼠标 / 触控笔拖拽切条**：`pointerdown/move/up` + `setPointerCapture`（P2 可选，不影响 P0 验收）。
- 只做**纵向**手势：`|dy| <= |dx| * 1.2` 时放弃接管；起手 `x < 24px` 直接不接管，把左边缘右滑让给 iOS 的「返回」。

### 2.2 采样

```js
let g = null;                       // 当前手势
let H = 667;                        // stage 高，open() 时与 resize 时更新

function onTouchStart(e) {
  if (state === 'switching' || state === 'closed' || isScrubbing) return;  // 动画/拖动中不接新手势
  if (e.touches.length !== 1) return;                                     // 双指 = 交给浏览器缩放
  const t = e.touches[0];
  if (t.clientX < UX.EDGE_GUARD) return;                                  // 让给系统边缘返回手势
  H = stage.clientHeight;                                                 // 手势内快照，不再更新
  g = {
    x0: t.clientX, y0: t.clientY,
    dy: 0, damped: 0,
    ly: t.clientY, lt: performance.now(), v: 0, vMax: 0,
    axis: null,                                                           // null | 'y' | 'x'
    target: null                                                          // 'next' | 'prev'
  };
  stopAllTransitions();
}

function onTouchMove(e) {
  if (!g) return;
  const t = e.touches[0];
  g.dy = t.clientY - g.y0;

  // 轴向锁：首次超过 8px 时一次性判定，之后不再改变（避免中途抖动导致横向纵向来回切）
  if (!g.axis && (Math.abs(g.dy) > 8 || Math.abs(t.clientX - g.x0) > 8)) {
    g.axis = Math.abs(g.dy) > Math.abs(t.clientX - g.x0) * UX.AXIS_LOCK ? 'y' : 'x';
    if (g.axis === 'x') { g = null; return; }                             // 横向：彻底放弃，不 preventDefault
  }
  if (!g) return;

  e.preventDefault();                                                     // 仅纵向接管后才阻止滚动
  g.target = g.dy < 0 ? 'next' : 'prev';                                  // 上滑 = 下一条
  g.damped = damp(g.dy, g.target);

  previewFrame(g.target);                                                 // 新帧用封面图占位，不建第二个 video

  const thresh = threshold();
  curFrame.style.transform = `translate3d(0,${g.damped}px,0)`;
  // 新帧固定在 ±8% 偏移处淡入（design-spec §10.9），不跟手滑动
  incFrame.style.transform = `translate3d(0,${g.target === 'prev' ? '-' : ''}8%,0)`;
  incFrame.style.opacity   = String(Math.min(0.55, Math.abs(g.damped) / (thresh * 1.15) * 0.55));

  // 速度采样（取最近一帧的瞬时速度，并保留手势期间最大值）
  const dt = performance.now() - g.lt;
  if (dt > 0) {
    g.v = Math.abs(t.clientY - g.ly) / dt;
    g.vMax = Math.max(g.vMax, g.v);
    g.ly = t.clientY; g.lt = performance.now();
  }
}

function threshold() { return Math.max(UX.THRESH_MIN, UX.THRESH_RATIO * H); }

// 阻尼：常规 0.55；该方向没有目标时切换为「橡皮筋」——最多 32px，拉不动
function damp(dy, target) {
  const ok = target === 'next' ? hasNext : hasPrev;
  if (!ok) return Math.sign(dy) * Math.min(Math.abs(dy) * UX.EDGE_DAMP, UX.EDGE_MAX);
  return dy * UX.DAMP;
}
```

> **跟手位移 vs 判定阈值是两个量**（实现最容易踩的坑）：
> - **跟手位移** `damped = rawDy * 0.55` 只负责视觉，不设上限（手指能拉多远，画面就走多远）。
> - **提交阈值**判定的是**手指原始位移 `rawDy`**，不是 `damped`。若误用 `damped`，`0.18H` 会变成 `0.18H / 0.55 ≈ 0.33H`（约 218px）手指行程，用户会觉得手势失灵。这是本规范唯一的强约束。
> - 阈值随 H 缩放：667 → 120px；804 → 145px；359（横屏）→ 被 `THRESH_MIN` 兜到 96px。横屏 stage 小，如果按 18% 只有 65px 会太灵敏、误触率飙升，所以设 96px 下限。

### 2.3 提交判定

```js
function onTouchEnd() {
  if (!g) return;
  const dist = Math.abs(g.dy);
  const v    = g.vMax;
  const target = g.target;
  const dirOk = target && (target === 'next' ? hasNext : hasPrev);
  const thresh = threshold();

  const committed = !!target && dist > 4 && dirOk &&
    (dist >= thresh || (dist >= UX.FLICK_MIN && v >= UX.FLICK_VEL));    // 阈值看 rawDy

  g = null;

  if (!target)          { springBack(null); return; }                   // 纯点按，不产生位移
  if (!dirOk)           { springBack(target); toast(target === 'next' ? '没有更多视频了' : '已经是第一条了'); return; }
  if (!committed)       { springBack(target); return; }
  commitSwitch(target);                                                 // → switching → §1.3 E3/E4
}
```

三条提交路径，任一满足即切换，否则必回弹——**任何时候松手都有确定结果，不存在"卡在中间"**：

| # | 路径 | 条件 | 作用 |
|---|---|---|---|
| 1 | 距离 | `rawDy ≥ max(96, 0.18H)` | 主路径，覆盖正常滑动 |
| 2 | 甩动 | `rawDy ≥ 40px` 且 `vMax ≥ 0.40 px/ms` | 兜住「快速一划」和拇指小幅快速滑动；视觉稿未定义，属本规范补充 |
| 3 | 回弹 | 其余 | 260ms 回到原位 |

速度取**手势期间最大值**（`g.vMax`），不用松手瞬间值：手指停住再抬起时瞬时速度≈0，会让甩动判定完全失效。

### 2.4 回弹与切换动画

```js
function springBack(target) {
  curFrame.style.transition = `transform ${UX.SPRING_MS}ms var(--ease-out)`;
  curFrame.style.transform  = 'translate3d(0,0,0)';
  incFrame.style.transition = `transform ${UX.SPRING_MS}ms var(--ease-out), opacity ${UX.SPRING_MS}ms var(--ease-out)`;
  incFrame.style.transform  = `translate3d(0,${target === 'prev' ? '-' : ''}8%,0)`;
  incFrame.style.opacity    = '0';
  after(UX.SPRING_MS, () => { clearTransition(curFrame); clearTransition(incFrame); hideIncFrame(); });
}

function commitSwitch(dir) {
  state = 'switching';
  lastSwitchAt = performance.now();
  const sign = dir === 'next' ? -1 : 1;

  // 旧帧：上移 8% + 淡出（不整屏滑走，避免"翻页"感和长距离重绘）
  curFrame.style.transition = `transform ${UX.SETTLE_MS}ms var(--ease-out), opacity ${UX.SETTLE_MS}ms var(--ease-out)`;
  curFrame.style.transform  = `translate3d(0,${sign * 8}%,0)`;
  curFrame.style.opacity    = '0';

  // 新帧：从 ±8% 归位到 0 + 淡入
  incFrame.style.transition = `transform ${UX.SETTLE_MS}ms var(--ease-out), opacity ${UX.SETTLE_MS}ms var(--ease-out)`;
  incFrame.style.transform  = 'translate3d(0,0,0)';
  incFrame.style.opacity    = '1';

  after(UX.SETTLE_MS, () => {
    index += (dir === 'next' ? 1 : -1);
    persistIndex(index);
    swapFrames();                       // DOM 角色互换，重置 transform/opacity/transition
    loadVideo(index);                   // 设 src；命中预热则 canplay 紧随其后
    if (state === 'switching') state = 'loading';
  });
}
```

| 动作 | 时长 | 曲线 | 位移 / 透明度 |
|---|---|---|---|
| 跟手 | 实时 | 无（`transition:none`） | 旧帧 `rawDy * 0.55`；新帧固定 `±8%` |
| 跟手时新帧淡入 | 实时 | 无 | opacity `0 → 0.55`（封顶，剩余 0.45 留给切换动画，避免松手瞬间"跳亮"） |
| 未过阈值回弹 | **260ms**（`--dur-3`） | `--ease-out` | 旧帧 → `0`，新帧 → `±8%` 且 opacity `→0` |
| 过阈值切换 | **420ms**（`--dur-4`） | `--ease-out` | 旧帧 `0 → ±8%` + opacity `→0`；新帧 `±8% → 0` + opacity `→1` |
| 退出刷流层 | **160ms** | `--ease-out` | 整层 opacity `→0`，再 `display:none` |
| 中央暂停图标停留 | **500ms** | — | 之后 200ms 淡出 |

**新帧用什么渲染？** 用**封面图**（`cover` → 同名 `.jpg/.png/.webp` → 占位深色块 + 标题首字），**不创建第二个 `<video>`**。理由：动画期间同时解码两条会掉帧，双 video 常驻也吃内存。视频在切换完成后才设 `src`，用 `opacity` 交接，视觉上是连续的。

### 2.5 节流

- 全局 `lastSwitchAt`，`COOLDOWN = 420ms`，**等于切换动画时长** → 动画没播完时下一次切换不可能开始，两者天然咬合，不需要额外留白。
- 冷却窗口内：手势提交、`wheel` 提交、键盘 `↑↓` **一律忽略**；但 `switching` 状态本身就是更硬的闸（`onTouchStart` 直接 return，连 `y0` 都不记）。
- 边界橡皮筋期间（`!hasNext` / `!hasPrev`）不参与冷却：用户可以在边界反复试探，每次都回弹 + toast 会被自己刷屏，所以 **toast 去重**（同文案 1.5s 内不重复弹）。

---

## 3. 滚轮与键盘

### 3.1 wheel

绑定在刷流层上，`{passive:false}`，且只在 `state !== 'closed'` 时生效。

```js
let acc = 0, accT = 0, wheelLock = false;

function onWheel(e) {
  if (state === 'closed') return;
  if (e.target.closest('[data-no-wheel-switch]')) return;   // 进度条区域不切条
  e.preventDefault();

  // 1) 归一化：不同设备 deltaMode 不同
  let d = e.deltaY;
  if (e.deltaMode === 1) d *= 16;                 // LINE → px
  else if (e.deltaMode === 2) d *= H;             // PAGE → px
  if (e.ctrlKey) return;                          // 触控板双指缩放，不算滑动

  // 2) 冷却窗口：直接丢弃（不累计），避免冷却结束时突然连跳
  if (performance.now() - lastSwitchAt < UX.COOLDOWN) { acc = 0; return; }

  // 3) 120ms 窗口内累加，达到阈值才提交
  const now = performance.now();
  if (now - accT > UX.WHEEL_ACCUM_MS) acc = 0;
  accT = now;
  acc += d;
  if (Math.abs(acc) < UX.WHEEL_ACCUM_STEP) return;
  const dir = acc < 0 ? 'next' : 'prev';          // 上滚 = 下一条
  acc = 0;

  if (dir === 'next' && !hasNext) { toast('没有更多视频了'); return; }
  if (dir === 'prev' && !hasPrev) { toast('已经是第一条了'); return; }
  commitSwitch(dir);
}
```

要点：
- **方向映射：上滚（`deltaY < 0`）= 下一条**。与手指上滑同构——「内容向上移动 = 前进」，只有一套心智模型。
- 归一化后鼠标单格（`deltaY = 100/120`）立刻超过 60 阈值 → 一格一条；触控板小 delta 需累加，避免「轻轻一划跳三条」。
- `data-no-wheel-switch` 挂在进度条容器上：在进度条上滚轮不动队列（避免想微调进度却整条跳走）。
- 冷却窗口内**清零累加器**而非继续累积，否则 420ms 一到就会把之前的量一次性用掉，出现「停顿后突然跳条」。

### 3.2 键盘

全局 `keydown`，挂在 `document`：

| 键 | 行为 | 备注 |
|---|---|---|
| `Space` | `playing→paused` / `paused→playing` / `ended→playing(重播)` / `error→重试` | 必须 `preventDefault()`，否则页面滚动 + 激活焦点按钮 |
| `ArrowUp` | **下一条** | 与 wheel 同向（内容上移=前进） |
| `ArrowDown` | **上一条** | |
| `ArrowLeft` | `currentTime - 5s` | 夹到 `[0, duration-0.2]` |
| `ArrowRight` | `currentTime + 5s` | |
| `M` | 静音切换 + toast「已静音」/「已开启声音」 | |
| `Escape` | 退出刷流 | |
| `Home` / `End` | 进度跳到 0 / 末尾 | 只在焦点在进度条上时 |
| `Tab` | 层内循环（focus trap） | |

```js
function onKeyDown(e) {
  if (state === 'closed') return;
  const el = document.activeElement;
  if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable)) return; // 输入框优先，全部禁用
  if (e.metaKey || e.ctrlKey || e.altKey) return;                                              // 不吃浏览器快捷键

  const onSlider = el && el.getAttribute('role') === 'slider';

  switch (e.key) {
    case ' ':
      e.preventDefault(); togglePlay(); return;
    case 'ArrowUp':   e.preventDefault(); step('next'); return;                 // 焦点在进度条上也切条
    case 'ArrowDown': e.preventDefault(); step('prev'); return;
    case 'ArrowLeft':
      if (onSlider) { e.preventDefault(); seekBy(-UX.SEEK_STEP); }
      else          { e.preventDefault(); seekBy(-UX.SEEK_STEP); }
      return;
    case 'ArrowRight':
      e.preventDefault(); seekBy(+UX.SEEK_STEP); return;
    case 'Home': if (onSlider) { e.preventDefault(); seekTo(0); } return;
    case 'End':  if (onSlider) { e.preventDefault(); seekTo(duration - 0.2); } return;
    case 'm': case 'M': e.preventDefault(); toggleMute(); return;
    case 'Escape': e.preventDefault(); closeStream(); return;
  }
}

function step(dir) {
  if (performance.now() - lastSwitchAt < UX.COOLDOWN) return;   // 与手势共用冷却
  if (dir === 'next' && !hasNext) return toast('没有更多视频了');
  if (dir === 'prev' && !hasPrev) return toast('已经是第一条了');
  commitSwitch(dir);
}
```

**已知取舍（写清楚，别让前端以为是 bug）**：进度条获得焦点时，`↑/↓` 仍然切条，只有 `←/→` 调进度。这样键盘用户在「拖动进度」与「切条」之间不需要先 Tab 离开滑块；`←/→` 与滑块的增减语义一致，冲突最小。

**没有输入框的子场景**：刷流层打开时目录被遮住，焦点已被 trap 在层内，所以「输入框聚焦禁用」主要保护的是「目录搜索框聚焦时按空格仍会滚动页面」的旧 bug——层关闭时我们的 handler 会直接 return，天然安全。

---

## 4. 队列构建与索引恢复

### 4.1 四种来源

```js
function buildQueue(source) {
  const all = flatAll();                                  // 按 list.json 分类顺序 + 分类内顺序扁平化
  if (source === 'all') return all;

  if (source.startsWith('cat:')) {
    const key = source.slice(4);
    return all.filter(v => v.catKey === key);
  }

  if (source === 'collect') {
    const fav = new Set(read('vh.fav', []));
    return all.filter(v => fav.has(v.id));                // 决策：按 list.json 顺序，不按收藏时间
  }

  if (source.startsWith('search:')) {
    const kw = source.slice(7).trim().toLowerCase();
    if (!kw) return all;
    return all.filter(v => v.title.toLowerCase().includes(kw) || v.catName.toLowerCase().includes(kw));
  }
  return all;
}
```

- `collect` 用 **`list.json` 全局顺序**过滤，不用 `vh.fav` 的插入顺序：`vh.fav` 只有 id 数组没有时间戳，且收藏顺序在 UI 上不可见，按目录顺序反而「刷起来和目录一致」，符合预期。
- `search:<kw>` 的 `kw` 存入 localStorage 前做 `trim()`；同一关键词重复搜索不新增队列，`source` 字符串相同即命中恢复（见 4.2）。
- 每条视频对象在扁平化时补 `catKey` / `catName`，供搜索匹配分类名与底部胶囊标签使用。

### 4.2 恢复上次索引（**关键决策**）

```js
function resolveStart(source, queue, explicitIndex) {
  // 优先级 1：用户点了某张卡片/某条结果 → 必须从这条开始
  if (Number.isInteger(explicitIndex) && explicitIndex >= 0) return clamp(explicitIndex);

  // 优先级 2：来源相同才续播
  const savedSource = read('vh.streamQueueSource', null);
  const savedIndex  = read('vh.streamQueueIndex', 0);
  if (savedSource === source && Number.isInteger(savedIndex)) {
    if (savedIndex >= 0 && savedIndex < queue.length) return savedIndex;
    return 0;                       // 数据变短了 → 回第一条（不 clamp 到末尾，末尾是「播完了」的死角）
  }

  // 优先级 3：来源不同 → 从头开始
  return 0;
}
```

**结论（务必对齐）：**

| 场景 | 行为 |
|---|---|
| 来源相同（如上次 `cat:funny` 第 7 条，这次还点【刷该分类】） | **续播第 7 条** |
| 来源不同（上次 `cat:funny`，这次点顶部【刷视频】= `all`） | **从第 1 条开始**，并立刻把 `source` 覆盖为新来源 |
| 用户点了具体卡片（显式索引） | **从该卡片开始**，忽略已存索引（覆盖写） |
| 已存索引越界（`list.json` 变短） | 从第 1 条开始（不 clamp 到末尾，避免一进来就是「播完了」） |
| 队列为空 | 不开层，toast（文案见 §7.1） |
| sequence 播完整个队列 | 索引被写成 `0`（§1.4），下次从头 |

> 为什么不「来源不同也尽量续播」？不同队列的索引语义完全不同（`all` 的第 7 条和 `cat:funny` 的第 7 条是两个视频），续播会让用户一进来看到不认识的画面，比「从头开始」更困惑。

### 4.3 索引写入时机

- `open()` 时：立即写 `source` + 解析出的 `startIndex`。
- 每次切换**提交后**（`commitSwitch` 的 `after` 回调里）：立即写 `index`。
- `ended` 且 `sequence` 且 `!hasNext`：写 `0`（§1.4）。
- 退出（E12）：**不写**（已经是最新值）。

---

## 5. 资源生命周期与预加载

### 5.1 销毁旧视频（顺序不能乱）

```js
function unloadVideo(v, { keepSrc = false } = {}) {
  destroying = true;            // ① 先立闸，让所有回调早退
  try { v.pause(); } catch (_) {}          // ② 立刻停声音与解码
  v.onloadedmetadata = v.oncanplay = v.onplaying = null;   // ③ 解绑全部监听
  v.ontimeupdate = v.onended = v.onerror = v.onstalled = null;
  v.onwaiting = v.onseeked = v.onprogress = null;
  if (!keepSrc) {
    v.removeAttribute('src');  // ④ 清地址
    v.load();                  // ⑤ 强制中止未完成请求 + 释放解码器
  }
  v.removeAttribute('poster');
  destroying = false;
}
```

- 为什么 `destroying` 闸必须最先立：`v.load()` 会同步触发 `emptied`、并可能触发 `error`，如果监听还在，就会误判成「这条视频挂了」，弹出错误态。任务书里的顺序是 `pause→清src→load→移除监听`，本规范等价但更安全：**先立闸 → pause → 解绑 → 清 src → load**。功能等价，行为可预期。
- `keepSrc=true` 只用于「进度条 seek 重载」这类同条重试场景（重试不该先清 src，否则等于重新下载）。
- 切条时旧帧的 `src` 释放发生在**动画结束之后**（`after(SETTLE_MS)`），不是提交瞬间——否则旧帧在淡出过程中会先黑掉，用户看到的就是「画面先变黑再切走」。

### 5.2 设新条

```js
function loadVideo(i, { force = false } = {}) {
  cur = queue[i];
  state = 'loading';
  showCover(cur);                       // 先上封面，避免黑屏
  setLoading(true);
  clearTimeout(loadTimer);
  loadTimer = setTimeout(onLoadTimeout, UX.LOAD_TIMEOUT);

  video.poster = coverUrl(cur);         // 便于原生首帧
  video.src = playUrl(cur);             // WORKER_BASE + '/' + path
  video.load();
  preloadNext();                        // §5.3
}
```

### 5.3 预加载下一条（单实例，只 warm metadata）

```js
const pre = document.createElement('video');   // 全局唯一，永不 append 到可视区
pre.preload = 'metadata'; pre.muted = true; pre.playsInline = true;

function preloadNext() {
  const nxt = queue[index + 1];
  if (!nxt) { pre.removeAttribute('src'); pre.load(); return; }
  pre.removeAttribute('src'); pre.load();      // 先断掉上一条的预取
  pre.src = playUrl(nxt);
  pre.load();                                  // 只取容器信息 + 首帧关键帧，不下载全片
}
```

- **只有一个离屏实例**，不复用第二种预加载策略（不预加载下下条），内存可控。
- 目的：① `metadata` 命中 HTTP 缓存，切过去能更快 `canplay`；② 提前拿到 `duration` 供进度条满格，避免切条瞬间进度条从 0 跳到 100%。
- 切条提交时若发现已缓存（`pre.readyState >= 1` 且 `pre.currentSrc === 目标地址`），可直接把 `pre.duration` 填进 UI，减少 "duration 未知" 闪烁。
- 不动 `pre` 的播放状态、不读它的 `currentTime`，它只是暖机。

### 5.4 静默重试（出错误卡之前）与「不再自动重试」（出卡之后）

这里有两件**不同**的事，别混成一件，也别只听一半：

| | 静默重试（本规范要求） | 出卡后的自动重试（**禁止**） |
|---|---|---|
| 时机 | `mediaError` 后、错误卡出现**之前** | 错误卡已显示之后 |
| 次数 | 首发 + 最多 2 次，共 3 次，退避 0 / 800 / 2000ms | 0 次 |
| 用户可见 | 只有封面 + 加载环，**无 toast、无卡片** | （不允许发生） |
| 理由 | 一次丢包/一次代理 502 不该立刻宣告失败 | 弱网下无限请求会烧流量、也会让用户看着按钮自己狂闪 |

design-spec §10.12 写的「自动重试不做」指的是**右列**：错误卡出现后不许自己重试，只能用户点「重试」。左侧这 2 次静默重试是透明发生的，用户根本不知道它重试过 —— 所以不冲突。

```js
function onError(e) {
  if (destroying) return;
  clearTimeout(loadTimer);
  const err = video.error;
  const code = err ? err.code : 0;
  // 格式/404/代理 403：重试无意义，直接出卡
  if (code === MediaError.MEDIA_ERR_SRC_NOT_SUPPORTED) return toError('unsupported', code);

  attempt++;
  if (attempt <= UX.RETRY_DELAYS.length - 1) {          // 共 3 次尝试（首发 + 2 次静默重试）
    setTimeout(() => loadVideo(index, { keepSrc: true }), UX.RETRY_DELAYS[attempt]);
    // 注意：这里不 toast、不显示卡片，用户只看到封面还在转
  } else {
    toError('failed', code);                            // 出卡 → 之后只能手动「重试」
  }
}
```

- `attempt` 在 `loadVideo` 成功进入 `playing` 时归零；用户手动点「重试」时重置为 1。
- 网络类错误（`MEDIA_ERR_NETWORK` / `MEDIA_ERR_DECODE` / `MEDIA_ERR_ABORTED`）走静默重试；`SRC_NOT_SUPPORTED` 不重试。
- 重试总耗时 0 + 800 + 2000 ≈ 2.8s，仍在耐心内；期间封面常驻，不让画面裸黑，也不要在这期间显示「还在重试」之类的话——用户没被告知过失败，就不该看到"重试"。
- 技术错误码通过 `data-err` 挂到卡片 DOM 上（`toError(variant, code)`），副文案给中文人话，见 §7.2。

---

## 6. 进度与收藏同步

### 6.1 进度写入

```js
function writePos(force = false) {
  if (!cur || isScrubbing) return;                 // 拖动中不写
  const t = video.currentTime, d = video.duration;
  if (!d || !isFinite(d)) return;
  if (t <= UX.POS_MIN) return;                     // 看开头 3s 内不记
  if (d - t <= UX.POS_TAIL) { clearPos(cur.id); return; }  // 快到结尾 = 看完了，清掉

  const now = Date.now();
  if (!force && now - lastPosWrite < UX.POS_WRITE_MS) return;  // 4s 节流
  lastPosWrite = now;
  write('vh.pos.' + cur.id, Math.round(t));
  bus.emit('pos', cur.id);        // 不在 timeupdate 里直接动 DOM，交给订阅方
}
```

- 触发点：`timeupdate`（节流 4s）、`pause`（`force`）、`close`（`force`）、切条提交前（`force`）、`visibilitychange→hidden`（`force`）。
- **绝不**在 `timeupdate` 里直接改 DOM 全量渲染；只 `bus.emit('pos', id)`，由订阅方按 `data-id` 定位单个卡片进度条。
- `vh.recent` **不在这里写**（每 4s 写一次 `vh.recent` 是无谓写盘）：只在 `loadVideo` 成功后调一次 `touchRecent(cur.id)`（去重后插到最前，截断 24）。

### 6.2 seek 恢复

```js
function restorePos() {
  const saved = Number(read('vh.pos.' + cur.id, 0));
  const d = video.duration;
  if (!saved || !isFinite(d)) return;
  if (saved <= UX.POS_MIN) return;                 // 只看过开头 → 从头
  if (d - saved <= UX.POS_TAIL) return;            // 距结尾不足 5s → 从头（不然一进去就播完了）
  video.currentTime = saved;
  hint(`已续播 ${fmt(saved)}`);                     // 顶部轻提示，2000ms 淡出，aria-live=polite
}
```

- 恢复时机：`loadedmetadata` 后、`play()` 之前（避免先播 0.3s 再跳回，产生"闪一下"）。
- 只有 `<video>` 的 `seekable` 有效时才恢复；若 `seekable.length === 0`（代理不支持 Range）→ 跳过恢复，直接从头播，并设 `seekable=false` 禁用进度条拖动（见 §12）。

### 6.3 收藏同步（决策：单一写入点 + 轻量事件总线）

**决策：`Store` 模块为唯一写入者 + `bus` 派发变更事件；不做全量 `render()`。**

```js
const bus = new EventTarget();
const Store = {
  toggleFav(id) {
    const set = new Set(read('vh.fav', []));
    const on = !set.has(id);
    on ? set.add(id) : set.delete(id);
    write('vh.fav', [...set]);
    bus.emit('fav', { id, on });        // 一个事件，三处订阅
    return on;
  }
};
```

订阅方（各自只改自己那一小块）：

| 订阅方 | 收到 `fav` 后做什么 |
|---|---|
| 目录卡片爱心 | `card[data-id="id"] .fav` 切图标 + `aria-pressed` |
| 顶部收藏角标 | 重算收藏集合大小写 `textContent`（顺带 `aria-label="收藏，共 N 条"`） |
| 收藏视图 | 若当前处于收藏视图：`on` → 插入卡片；`off` → 移除卡片 + 若为空显示空状态 |
| 刷流爱心 | 切实心/空心 + `aria-pressed` + 文案 |
| 刷流队列（`collect`） | **不从当前队列里移除**（见 §12-H5） |

为什么不用「统一 render」：目录可能有上百张卡片，收藏一次就重渲整个网格会掉帧且丢失折叠态；事件粒度足够细（只影响 1 个 id + 1 个数字），代码也不复杂。
为什么不用「直接在各处调刷新函数」：三处会互相遗漏；`bus` 让「新增第四处」变成加一个订阅即可。

`pos` 事件同理：只更新对应卡片的进度条宽度与「已看 1:12」小字。

---

## 7. 边界、空状态与全部文案

> 全部为**最终上线文案**。短句、口语、不用感叹号、不用「请重试」。标点统一中文全角；省略号用「…」。

### 7.1 空队列（不发 toast 以外的东西，绝不开一个黑屏层）

| 场景 | 文案 |
|---|---|
| `all` 队列为空 | 这里还没有视频 |
| `cat:<key>` 为空 | 这个分类还空着 |
| `collect` 为空 | 还没有收藏，先去挑几个喜欢的 |
| `search:<kw>` 为空 | 没找到「{kw}」，换个词试试 |

> `collect` / `search` 空时，除了 toast，入口按钮本身也应不可点（`aria-disabled`），双保险。但用户从收藏视图/搜索结果点「刷」时必然非空，所以 toast 是兜底。

### 7.2 边界与播放态

| 场景 | 文案 | 呈现 |
|---|---|---|
| 第一条再下滑 | 已经是第一条了 | toast 1800ms |
| 最后一条再上滑 | 没有更多视频了 | toast（结束条不消失） |
| sequence 播完整个队列 | 说明文字「已看完本队列」/ 主按钮「重播」/ 次按钮「回到第一条」 | **信息栏上方 48px 横条**（design-spec §15.2），延迟 240ms 滑出、常驻不自动消失；**不是中央卡片**。`data-last="true"` |
| stop 模式播完（队列中间某条） | 说明文字「这条播完了」/ 主按钮「重播」/ 次按钮「回到第一条」 | 同一条，`data-last="false"`——队列没看完，不能说"已看完本队列" |
| loopSingle 播完 | 无文案 | **不出结束条**（自己会循环，没有"结束"这件事） |
| 断点续播 | 已续播 1:12 | 顶部轻提示 2000ms |
| 加载超过 15s | 网速有点慢，这条还没加载出来 / 副「已等待 15 秒」 | 中央卡片；主「再等等」、次「跳过这条」 |
| 加载失败（静默重试耗尽） | 这条视频加载失败了 / 副「文件格式不支持」或「网络中断」 | 中央卡片；主「重试」、次「跳过这条」 |
| 点「重试」进行中 | 重试中 | 同一主按钮：文字替换 + 14px 旋转环 + `opacity:.6` 禁用，失败后可再点 |
| 静默重试中（未出卡片） | 不加任何提示 | 只保留封面，用户看到的是「还在加载」，**不弹 toast**（弹了等于提前宣告失败） |
| 静音自动播放（iOS 首次） | 轻点右侧喇叭，开启声音（`<360px` 视口用「点右侧喇叭开声音」） | 气泡挂音量按钮左侧，**延迟 800ms** 出现，3s 自动淡出；点气泡 / 点音量 / 切条 / 退出立即消失 |
| 被系统拦下播放 | 轻点画面继续播放 | 中央按钮 |
| 静音切换 | 已静音 / 已开启声音 | toast。**注意**：静音态 rail 标签颜色**不压暗**（压到 `.60` 会掉到 3.05:1），仍 `#ffffff` |
| 收藏切换（刷流层） | 已收藏 / 已取消收藏 | toast 1800ms；同时爱心 `--ease-pop 240ms` 弹跳 1→1.18→1 |
| 模式切换 | 连播 / 循环 / 停止（与按钮标签同一套词，见 §7.3） | toast |
| 复制链接成功 | 链接已复制 | toast 1800ms；同时图标换 `check` 1.2s、标签换「已复制」（**视觉上不再有绿色**，见下方说明） |
| 复制失败 | 复制不了，长按视频试试 | toast + 弹出可选中文本的地址条 |
| `list.json` 拉取失败（目录） | 视频列表没拿到，检查下网络再试 | 目录错误态 +「重新加载」 |
| localStorage 不可用 | **静默降级**，不提示 | 收藏/进度仅在内存生效 |
| 只读/不可 seek（代理无 Range） | 这条暂时拖不动进度 | toast，一次性（同一条不重复） |

**错误卡副文案的取舍**：视觉稿原本把 `MEDIA_ERR_SRC_NOT_SUPPORTED` 这类技术错误码当副文案。给普通用户看 27 个英文字符没有意义，改成中文一句话（「文件格式不支持」「网络中断」），**技术错误码写进 DOM 的 `data-err` 属性**供排查 —— 用户看到人话，开发者仍能 F12 拿到码。

**为什么「复制成功」不额外加强文案**：视觉稿把「复制成功」的绿色去掉了（`#30d158` 压中灰素材只有 1.71:1），只剩「图标换 check + 标签换『已复制』」。有人会想靠 toast 补强，比如写成「链接已复制，可直接分享」。不采纳，理由三条：
1. 用户点「链接」这个按钮的目的本来就是分享，说「可直接分享」等于把已知信息再说一遍；
2. 按钮文案已经变成「已复制」，视线落点上已经有确认，toast 是补一次，不是唯一通道；
3. 这一刻用户想的是去粘贴，多 5 个字只是延后他的下一个动作。
所以文案保持 4 字「链接已复制」，只把时长统一到 1800ms（比通用 1600ms 多 200ms，因为它现在承担的确认责任更重了）。

### 7.3 三条播放模式的文案（按钮标签 / toast / aria-label 三处必须一致）

右侧按钮下方的文字标签只有 2 个字（design-spec §10.4 已定），**toast 跟标签用同一套词**，避免同一个概念出现两套名字；展开解释只放在 `aria-label` 里给读屏用户。

| mode | 图标（design-spec §11） | 按钮标签 | toast | `aria-label` |
|---|---|---|---|---|
| `sequence` | 循环箭头，无角标 | 连播 | 连播 | 播放模式：顺序连播，点击切换 |
| `loopSingle` | 循环箭头 + 中央数字 `1` | 循环 | 循环 | 播放模式：单条循环，点击切换 |
| `stop` | 循环箭头 + 右下非默认圆点 | 停止 | 停止 | 播放模式：播完停止，点击切换 |

> 为什么不让 toast 说「顺序连播」：用户眼睛刚看过按钮上的「连播」，toast 换成四个字会让人怀疑是否切到了别的功能。**同一概念一套词**优先于「把话说全」。

### 7.4 toast 规则

- 单容器，`position:fixed; left:50%; transform:translateX(-50%); bottom: calc(88px + env(safe-area-inset-bottom)); z-index: var(--z-toast)`（= 950，高于刷流层 900）。这个位置刻意避开底部信息栏（标题+胶囊+进度条）和右侧 rail，不遮挡任何可点区域。
- **单容器、覆盖式，不堆叠**。同文案重复触发 → 重置计时；不同文案 → **后来者直接替换先到者**（不做多条队列）。
  - 这里改过一版：早期写的是"最多同时 2 条、先进先出"。**已废弃** —— 堆叠第二条会往上长，盖住底部信息栏与进度条，而可点区域被遮挡的代价大于"两条都看到"的收益。
  - **唯一例外**：`role="alert"` 的错误类 toast 优先级最高，**不被普通 toast 覆盖**；反过来说，普通 toast 在错误类显示期间直接丢弃，不抢位置。
  - 边界反复试探时靠去重挡住，不靠队列：**1.5s 内相同文案直接吞掉**。
- `role="status" aria-live="polite" aria-atomic="true"`；错误类换成 `role="alert"`。
- `prefers-reduced-motion` 下只做 opacity 淡入（120ms），不做位移。
- **时长 1800ms**（`UX.TOAST_MS`，与 design-spec §9.4 一致；两处都是 1800，不是 1600 也不是 2400）。

---

## 8. 可访问性

### 8.1 焦点管理

| 时机 | 动作 |
|---|---|
| 打开刷流 | `opener = document.activeElement` → 层渲染后 `layer.focus()`（`tabindex="-1"`）；随后 `#app.inert = true` + `aria-hidden="true"`（不支持 `inert` 的浏览器降级为 `aria-hidden` + 手动 `tabindex="-1"` 遍历） |
| 层内 Tab | focus trap，顺序固定：`返回 → 收藏 → 模式 → 复制 → 音量 → 进度条`（与 design-spec §10.10 一致，共 6 个可聚焦元素；`<video>` 与层容器是 `tabindex="-1"`，不进 Tab 序列）。可见时在序列尾部追加：结束条 `重播 → 回到第一条`／错误卡 `重试 → 跳过这条`；隐藏时用 `display:none` 让其自然退出序列 |
| 关闭 | `#app.inert = false` → `opener.focus()`；`opener` 已不可见/不在 DOM → 焦点给顶部【刷视频】按钮（`data-opener="stream"` 的元素） |
| 切条 | **焦点不动**（保持在层容器或刚操作过的按钮上），不要因为 DOM 重排丢焦点；用 `swapFrames` 而非重建整棵子树 |
| 错误态出现 | 焦点**不自动**跳到重试按钮（会打断读屏朗读），只通过 `aria-live="assertive"` 播报错误 |

### 8.2 ARIA 标注（可直接抄）

```html
<div id="streamLayer" role="region" aria-label="刷视频" tabindex="-1">
  <video id="vMain" playsinline webkit-playsinline
         aria-label="当前视频：{title}，第 3 条，共 42 条"></video>

  <button id="btnBack"  aria-label="返回目录">…</button>
  <button id="btnFav"   aria-pressed="false" aria-label="收藏这条视频">…</button>
  <button id="btnMode"  aria-label="播放模式：顺序连播，点击切换">…</button>
  <button id="btnCopy"  aria-label="复制这条视频的播放链接">…</button>
  <button id="btnMute"  aria-pressed="false" aria-label="静音">…</button>

  <div id="progress"
       role="slider" tabindex="0"
       aria-label="播放进度"
       aria-valuemin="0" aria-valuemax="{duration}" aria-valuenow="{current}"
       aria-valuetext="1 分 12 秒，共 3 分 05 秒"></div>

  <p class="sr-only" id="srHint">上滑下一条，下滑上一条，空格暂停，M 静音，Esc 退出</p>
  <div id="toast" role="status" aria-live="polite" aria-atomic="true"></div>

  <!-- 结束条：.meta 的第一个 flex 子元素，不是中央卡片 -->
  <div class="meta">
    <p class="ended-hint" data-last="true" aria-live="polite">已看完本队列</p>
    <div class="ended-bar" role="group" aria-label="播放结束后的操作">
      <button class="eb-btn eb-btn--primary">重播</button>
      <button class="eb-btn eb-btn--ghost">回到第一条</button>
    </div>
    <h2 class="meta-title">…</h2>
    <div class="meta-row"><span class="meta-pill">搞笑日常</span><span class="meta-pos"><b>42</b> / 42</span></div>
  </div>

  <!-- 错误卡：stage 正中的独立卡片，与结束条不是一个元素 -->
  <div id="errCard" role="alertdialog" aria-modal="false" aria-labelledby="errTitle" aria-hidden="true">
    <h2 id="errTitle">这条视频加载失败了</h2>
    <p class="sub" data-err="MEDIA_ERR_SRC_NOT_SUPPORTED">文件格式不支持</p>
    <button class="err-btn err-btn--retry">重试</button>
    <button class="err-btn err-btn--ghost">跳过这条</button>
  </div>

  <!-- iOS 声音提示：文字本身即说明，不加 aria-label -->
  <div id="soundTip" role="status" aria-live="polite">轻点右侧喇叭，开启声音</div>
</div>
```

- 收藏/静音用 `aria-pressed` 表达开关态，不要只换图标。
- 模式按钮用 `aria-label` 描述**当前值 + 动作**（「播放模式：循环，点击切换」），读屏用户不需要靠图标猜；切换后必须同步更新这个字符串。
- 切条后更新视频元素的 `aria-label`（标题 + 位置），读屏可感知「换片了」；`#srHint` 只在首次进入播报一次，不要每次切条都念。
- **结束条**：`role="group" aria-label="播放结束后的操作"`，不是 dialog（它不阻断任何操作）。**`aria-label` 不要写「队列播放完毕」**——stop 停在队列中间时那句话也是谎报，读屏念出来的会和眼睛看到的「这条播完了」打架。`display:none` 时其内按钮自然不可聚焦，**不要**用 `visibility:hidden` 或 `opacity:0` 隐藏——那会留下两个"看不见但能 Tab 到"的按钮。说明文字 `.ended-hint` 挂 `aria-live="polite"`，条出现时播报一次当前那**一句**（`data-last` 已定好的那句），不要固定念「已看完本队列」。
- **错误卡**才是 `role="alertdialog" aria-modal="false"`：`aria-hidden="true"` 时必须同时 `inert`（否则 Tab 会进到看不见的按钮）。出现时 `role="alert"` 的文案区自动播报，**不自动把焦点移进卡里**，避免打断读屏朗读当前条标题。`aria-modal="false"` 意味着它只是"一篇内容"，不是必须回应的模态框（rail 和底部仍可用）。
- 结束条的**主按钮是「重播」**（白底），`aria-label="重播这条视频"`；次按钮「回到第一条」`aria-label="回到第一条，从队列开头重新开始"` —— 读屏用户不必猜"第一条"是哪个队列。
- 错误卡的主按钮是「重试」/「再等等」，次按钮「跳过这条」，`aria-label="跳过这条，播放下一个"`（末条时改为「跳过并结束队列」，因为此时的真实结果不是"下一个"）。
- 底部位置文案与视觉稿一致：`<b>3</b> / 42`（当前条加粗白，总数次级色），配 `aria-label="第 3 条，共 42 条"`。

### 8.3 对比度与视觉可达

- 白色文字压纯黑：21:1，达标。
- 底部信息栏、右侧按钮**必须**坐在不小于 `rgba(0,0,0,.55)` 的 scrim 上（或等效模糊玻璃）。原因：视频画面可能是纯白，白字直接压上去对比度会掉到 1:1。以「scrim 压亮画面」的最坏情况计算需 ≥ 4.5:1。
- 次级文字（`3 / 42`、时长）不用纯灰 `#8a8a8a`（在黑上约 3.9:1 不达标），用 `rgba(255,255,255,.78)` 以上。
- 图标按钮等非文本对比 ≥ 3:1；线性图标在黑色画面上加 1px 深色描边或 scrim。
- 焦点环：**刷流层内用白环** `outline: 2px solid #fff; outline-offset: 2px;`（design-spec §10.10；黑底上白环约 21:1，比品牌蓝更稳）；**目录页用** `var(--focus)` = 浅色 `#1677ff` / 深色 `#4d9bff`。禁止 `outline:none`。
- 收藏红心 `#ff2d55` 对黑底约 3.4:1（仅形状可辨），因此**必须有 `aria-pressed` + 形状差异（空心/实心）**，不能只靠颜色区分。

**⚠️ 白底素材场景（P1，必须实测，别只看黑底）**

视频画面可能是纯白，此时「半透明黑玻璃」的实际合成底只有中灰，白字白图标会掉到不合格。design-spec 已按纯白素材重算并改过 token，前端的实现必须严格用新值。

**合成色基准表（三种素材 × 三种状态，验收对照用）**

| 元素 | on 纯黑素材 | on 中灰素材 `#767676` | on 纯白素材 | 白图标/白字对比度（最差 = 白底） |
|---|---|---|---|---|
| rail 按钮底 `--s-glass .46`（默认） | `#000000` | `#454545` | `#8A8A8A` | **3.47:1**（图形 3:1 过） |
| rail 按钮 hover（叠暗 veil `.14`） | `#000000` | `#3B3B3B` | `#767676` | **4.52:1**（比默认更好） |
| rail 按钮 active（叠暗 veil-active `.26`） | `#000000` | `#333333` | `#696969` | ≈ 5.4:1 |
| 标签胶囊 `--s-glass-label .58` | `#000000` | `#363636` | `#6B6B6B` | **5.32:1**（文字 4.5:1 过） |
| 结束条 / 错误卡 `--s-card-bg .72` | `#000000` | `#212121` | `#474747` | ≥ 12:1 |
| 收藏红心 `#ff2d55` on 白圆 `#ffffff` | — | — | `#ffffff` | **3.65:1**（图形 3:1 过） |

读法：**黑底素材下一片 `#000000` 是正常的**——hover/active 的变化由 `border-color` 提亮 + `scale` 承担，不要因为"看不出变化"就把叠色改成加亮（设计稿 §17.7 第 3 条专门警示过）。

三条由此产生的硬性约束：
1. **rail 标签不许裸白字压画面**，必须坐在 `--s-glass-label` 胶囊里（16px 高）。`text-shadow` 在 WCAG 里**不算**对比度补偿，不能拿它当达标依据。
2. **hover / active 必须用汇色叠层，不许替换底色，而且 veil 是暗色（`rgba(0,0,0,.14)`）不是白色**。两种错法都要防：
   - 写成 `:hover{ background: rgba(255,255,255,.16) }` → 白底素材上按钮**整块消失**（底色被浅色替换 = 与画面同色）；
   - 「聪明地」叠**白色** veil → 白底素材合成色升到 `#9F9F9F`，图标对比度反而掉到 **2.65:1**，比不 hover 更差。
   正确写法只有一种：`background-color: var(--s-glass)` 不动 + `background-image: linear-gradient(var(--s-glass-veil), …)`（暗色）+ `border-color` 提亮。**这条比"按钮消失"更隐蔽，因为它看起来像"做了反馈"。**
3. 旧 token `--s-glass-hover` / `--s-glass-active` **已废**，统一用 `--s-glass-veil` / `--s-glass-veil-active`（design-spec §2）。
4. **「已收藏」的白圆按钮在白底素材上轮廓会与画面融合**：这是设计上有意的（靠 3.65:1 的红心识别）。a11y 侧必须保证 —— 红心为实心、`aria-pressed="true"`、**44×44 命中区不变**、切换时有 `--ease-pop` 弹跳 + toast「已收藏」。
   > **硬规则：可见性可以妥协，命中区不可妥协。** 任何"视觉上融进背景"的状态（白圆收藏、黑底 active 零变化、描边按钮在白画面上的边框），都只允许牺牲视觉显著性，**绝不允许**连带缩小可点区域或移除焦点环。
5. **颜色语义（可静态验收）**：刷流层全局只有「已收藏」会产生红色像素；复制成功不再是绿色、静音不再是灰色、循环态只用白点/数字。



**白字填充按钮：已定稿（方案 A，team-lead 裁定 + visual 已落 9 处）**

「白字压在填充上」的两处——导航【刷视频】主按钮、错误卡「重试」按钮——曾经用 `#1677ff`，白字只有 **4.11:1**，低于 AA。现统一改挂一组专用 token：

| token | 值 | 白字对比度 | 用在哪 |
|---|---|---|---|
| `--s-brand-btn` | `#0f6ae8` | **4.94:1** | 所有白字填充按钮的常态 |
| `--s-brand-btn-hover` | `#1a72ea` | **4.53:1** | hover（比常态亮一点，但仍过线） |
| `--s-brand-btn-active` | `#0958d9` | **6.16:1** | active |

三条硬约束（前端极易违反，验收会查）：
1. **`--brand` 本体不许动**。焦点环、封面/卡片进度条填充、分类标签激活描边、rail 的数字 `1` 都挂在它上面，这些是「蓝线/蓝环压在背景上」而不是「白字压填充」。把 `--brand` 改深会让进度环和焦点环变暗、层次塌掉。
2. **hover 不许用 `--brand-hover`（`#4096ff`）**。白字压它只有 **2.99:1**，连 3:1 都不到——比"4.11 勉强接受"更严重，是"hover 态比默认态还差"的明确 bug。历史上这里就是踩过的坑，别"顺手改回去"。
3. **深色主题不覆盖这三个值**。`--brand` 在深色下会变成 `#4d9bff`，若白字按钮跟着主题走，白字压 `#4d9bff` 只有 **2.99:1**。白字压色的对比度与底色主题无关，全站保持同一枚按钮蓝（design-spec §2.1 已写死这条注释）。

### 8.4 `prefers-reduced-motion: reduce` 降级

| 元素 | 常规模 | 降级 |
|---|---|---|
| 手势跟手位移 | 实时 transform | **保留**（这是直接操控反馈，不是装饰），`DAMP` 不变；仅关闭提交时的位移 |
| 回弹 / 切换位移 | 260ms / 420ms + transform | 时长 0ms，只保留 opacity 交叉淡入（160ms）；不做位移 |
| 中央播放态图标 | 缩放+淡出 | 仅淡出 |
| toast | 位移+淡入 | 仅淡入 120ms |
| 卡片 hover 抬升 | translateY(-2px) | 取消位移，只改阴影 |
| 骨架屏 shimmer | 循环扫光 | 静态灰块 + 文字「加载中」 |
| 进度条 hover 变粗 | 3px→5px | 保持 3px，只提高亮度 |
| 自动连播 | 正常 | **不降级**（这是内容行为，不是动效） |

同时尊重 `prefers-reduced-transparency`（若支持）：scrim 换成不透明 `#000`。

---

## 9. 移动端细节

### 9.1 iOS 静音自动播放（**关键决策**）

**结论：首次进入时无条件静音播放，再引导用户开启声音；绝不用「点击才能播放」拦住首屏。**

```js
async function safePlay() {
  try {
    // ① 首次进入（本次会话内尚未有过用户手势）先静音
    if (!hasUserGesture && isTouchDevice) {
      video.muted = true; mutedUI(true); needsSoundHint = true;
    }
    await video.play();
    if (needsSoundHint) showSoundHint();       // 「轻点右侧喇叭，开启声音」3s
  } catch (err) {
    if (err.name === 'NotAllowedError' || err.name === 'AbortError') {
      // ② 被策略拦下：退到全静音再试一次（iOS Low Power Mode 下仍可能失败）
      video.muted = true; mutedUI(true);
      try { await video.play(); showSoundHint(); }
      catch { state = 'paused'; showTapToPlay(); }   // ③ 最后手段：中央「轻点画面继续播放」
    } else { onError(err); }
  }
}
```

- 必须同时具备 `playsinline` 与 `webkit-playsinline`（旧 iOS），否则 iPhone Safari 会强制全屏接管。
- `hasUserGesture`：在第一次 `touchstart`/`click`/`keydown` 后置 true（本次会话级）。
- 用户点音量按钮 → 在**同一个手势回调内同步** `video.muted = false; video.play()`（若已暂停），保证脱离静音策略；不要放进 `setTimeout`，会丢掉手势上下文。
- 声音偏好在同一次会话内记住（内存态即可），**不写 localStorage**：下次冷启动仍走静音策略，避免"记得有声但播不出来"的静默失败。

### 9.2 双击全屏

- 判定：200ms 内两次 tap → 双击；单击延迟 200ms 后才执行 播放/暂停（否则暂停再恢复会闪）。
- 路径分叉：
  - 桌面 / Android Chrome：`stage.requestFullscreen()`（全屏**容器**，保留自定义控件），监听 `fullscreenchange` 重算 `H`；
  - iOS Safari（无 `Element.requestFullscreen`）：`video.webkitEnterFullscreen()` 走原生播放器，**会丢失自定义控件**，因此双击后 toast「再双击退出全屏」，并在退出后恢复我们的 UI 与音量状态。
- `fullscreenchange` 后必须重新测量 `H` 并重算 `thresh`（§2.3），否则全屏下手势阈值失真。

### 9.3 横竖屏

- 监听 `orientationchange` + `resize`（都节流 120ms）：重算 `H`、`thresh`；
- **手势进行中不重算**（`g !== null` 时排队到 `touchend` 后执行），否则手指下的阈值会从 120 跳成 96，手感发飘；
- 横屏**不改 stage 的 9:16 规则**（`--stage-gutter: 8px`，stage 变成 201.9×359），因此 `H = 359`、阈值被 `THRESH_MIN` 兜到 96px。
- **横屏时 rail 搬到 stage 外面的黑场里**（design-spec §10.14，`left: calc(100% + 16px)`）。理由：stage 只有 359 高，rail 四项无论怎么缩都放不下且会压标题；而横屏左右各有 305px 纯黑边是白送的。这样视频画面 100% 不被遮挡，标题拿到 178px 宽。详见 §10。
- **注意一个连带 bug**：rail 出了 stage 之后，「点画面暂停」的手势**必须绑在 stage 上，不能绑在 `.stream-outer` 上**——否则横屏点右侧按钮会先冒泡成「暂停」再执行按钮操作。纵向滑动切条仍绑 `.stream-outer`（要把左右黑边也算进可用手势区），两者事件目标不同，别图省事合成一个。
- `H` 的重算见 §9.5；横屏旋转瞬间要等 `resize` 稳定（节流 120ms）后再取 `clientHeight`，否则会读到中间态高度。


### 9.4 刘海安全区

结构与视觉稿保持一致（`design-spec` §10.1 / §10.6）：`.stream-outer` 只吃 `padding-top: env(safe-area-inset-top)` 与 `padding-bottom: env(safe-area-inset-bottom)`，返回按钮 `top: calc(8px + env(safe-area-inset-top))`，底部信息 `padding-bottom: calc(16px + env(safe-area-inset-bottom))`。**行为侧只加三条约束**：

- 返回箭头、右操作组、进度条三者**都不能**进入 `safe-area-inset-bottom` 区域（iOS 手势横条会抢触）。视觉稿已用 `--stage-gutter`（24px）把 stage 从屏幕底抬高，进度条贴 stage 底即可，天然避开。
- 进度条命中区 `height: 14px`（视觉只有 3px，`align-items:flex-end` 对齐到底），横向铺满 stage 宽；**不要**自己加负 margin 越过 stage 边界，`overflow:hidden` 会裁掉且影响点击区计算。

### 9.5 `100vh` 抖动

- 主方案与视觉稿一致：`--avail: calc(100dvh - var(--stage-gutter)*2)`，前面垫两行 `100vh` / `100dvh` 覆盖（老浏览器回落）。**不要**另写一套高度计算，否则 stage 尺寸会和视觉稿的表格对不上，手势阈值跟着错。
- 刷流层用 `position: fixed; inset: 0;`（跟随视觉视口，天然规避地址栏收缩导致的跳动），**不要**用 `top: 0; height: 100vh`。
- 兜底：`resize` 时 `documentElement.style.setProperty('--vh', innerHeight * 0.01 + 'px')`，仅供不支持 `dvh` 的老浏览器用 `calc(var(--vh,1vh)*100)`。
- `overscroll-behavior: none` + `touch-action: none` 于层上，杜绝橡皮筋与下拉刷新；打开层时 `body{overflow:hidden}` 并记录/恢复 `scrollY`。
- **`H` 的更新时机**：`open()`、`resize`（节流 120ms）、`orientationchange`、`fullscreenchange`。手势进行中（`g !== null`）不更新，排队到 `touchend` 之后——否则手指下的阈值会突然从 120 变成 145，手感发飘。

### 9.6 触摸与指针差异

| | 触摸 | 鼠标 | 触控笔 |
|---|---|---|---|
| 单击画面 | 延迟 200ms 判定单/双击 | 立即 | 同鼠标 |
| 进度条 | 手指拖动（命中区 14px） | hover 轨道 3→5px + 拖动 | 同鼠标 |
| 右侧按钮 | 44×44（视觉稿已达标） | 44×44 + `:hover` veil 叠色 | 同鼠标 |
| 右侧按钮（横屏 `max-height≤480`） | **36×36**、间距 10、图标 20（design-spec §10.14） | 同左 | 同左 |
| 返回按钮 | 40×40 | 40×40 | 同鼠标 |
| 滚轮切条 | — | `wheel` 累加 60px | — |
| 拖拽切条 | `touch*` + `preventDefault` | `pointer*`（P2 可选） | 同鼠标 |

---

## 10. 响应式断点策略

> **尺寸以 `design-spec.md` §10.2 为唯一来源**（`--stage-gutter` = 24 / 48 / 横屏 8；stage 用 `width: min(100%, avail*9/16)` + `aspect-ratio: 9/16` 保证精确 9:16）。本节只列**行为层**随之变化的东西，不重复抄视觉数值。

| 断点 | `--stage-gutter` | stage 高 `H` | 阈值 `max(96, 0.18H)` | 行为差异 |
|---|---|---|---|---|
| 375×812（手机） | 24 | 667 | **120px** | rail 44px 贴 stage 右内边 10px；标题 2 行；进度条 3px |
| 390×844 | 24 | 693 | 125px | 同上 |
| 768×1024（平板竖） | 24 | 967 | 174px | 标题 2 行，rail 仍贴 stage 内 |
| 1440×900（桌面） | 48 | 804 | 145px | rail `right:16px`；标题 20/28 单行可容；进度条 hover 5px + 时间提示；滚轮主导 |
| 812×375（手机横屏） | 8 | 359 | **96px**（被下限兜住） | **rail 出 stage**（design-spec §10.14）：`left: calc(100%+16px)`，按钮 36/图标 20/间距 10 → 总高 254px，落在 x 523–559、y 52–306；底部信息栏 x 12–190、y 303–359 → **零重叠**；标题单行 178px 宽；返回 32px；scrim 缩到 72/140 |

> 横屏判定只用 `(orientation: landscape) and (max-height: 480px)`，**不要用 `max-width`** —— 这样 iPad 分屏、Windows 小窗矮横屏会自动命中同一套降级，不用额外写规则。

行为层交叉约束（验收点）：
- **375×812**：rail 4 项（310px）+ 返回 40 + 进度条 14 + 底部信息 3 行 **全部完整可见**，不重叠、不裁切（310 < 667 有余量）。
- **1440×900**：rail 在 stage 内部右侧（视觉稿就是贴 stage 右内边），不越出 stage；stage 居中，两侧留黑场。
- ~~**横屏 812×375**：不能再沿用「缩小 + 下沉 rail」——4 项缩到 276px 还是不够，且下沉到 `bottom:96px` 后 rail 占 y 167–359、信息栏占 y 303–359，直接重叠 56px，标题会被第 4 个按钮盖住。~~ **〔已废弃方案，禁止实现〕** 上面这句是**被否掉的旧方案及否掉它的理由**，只作历史记录。**横屏唯一实现口径是上一行表格：rail 出 stage**（`left: calc(100% + 16px)`，按钮 36 / 图标 20 / 间距 10）。全文**不存在**「横屏 rail 仍在 stage 内 / bottom:96px / 按钮 40 / 图标 22」这种口径 —— 凡是搜到 `bottom:96` 的都只在本句里，别照着写。
- 任意断点下，底部信息栏与进度条不重叠（间距 ≥ 10px）；竖屏时标题右侧 `padding-right: 76px` 保证不压 rail，横屏时这个 padding 降到 12（rail 已不在画面内）。
- 字号不随 `vw` 缩放，一律走视觉稿的 `--fs-*` 阶梯。



---

## 11. 关键界面线框要点

只列**行为相关**的骨架，位置细节交给 `design-spec.md`。

### 11.1 目录页（结构顺序不可变）

```
┌ 固定导航 ─────────────────────────────────────┐
│ Logo/站点名   搜索框(含清空)  ❤N   [刷视频]  ◐ │
└───────────────────────────────────────────────┘
  [最近观看横向条]  ← 无数据整块不渲染（不是空盒子）
  [分类快捷标签]    ← 点击滚动定位 + 每项一个「刷该分类」入口
  ┌ 分类区块 ×N ────────────────────────────────┐
  │ 标题  (数量)                      [折叠 ▾]  │
  │ ┌卡片┐┌卡片┐┌卡片┐ ...                      │
  │ │16:9缩略图 + 时长角标 + 进度条(有进度时)    │
  │ │标题2行 / 大小 · ❤ · [刷]                  │
  └─────────────────────────────────────────────┘
  搜索态：结果区独立，顶部一行「找到 12 条」+ [刷搜索结果]
```

交互要点：
- 搜索 `input` 事件防抖 180ms；`Esc` 清空并退出搜索态；清空按钮 `aria-label="清空搜索"`。
- 折叠状态**不持久化**（刷新回到全展开，避免"我明明有视频却看不到"的困惑）。
- 卡片整体可点（进目录预览？本版无预览 → 卡片点击无跳转，只有【刷】进入刷流）。**决策：卡片主点击 = 进入刷流并从这条开始**，❤ 与【刷】是独立按钮（`stopPropagation`）。理由：单文件站无详情页，点卡片无反应是死交互。
- 骨架屏数量按视觉稿：桌面 8（2×4）、平板 6、手机 6（3×2）；容器 `aria-busy="true"`，加载完成后移除。骨架与真实卡片**同高同位**（标题固定两行高度是关键），否则加载完成会整页跳动。

### 11.2 刷流层

```
竖屏（stage 内）                          横屏 812×375（rail 出 stage）
┌ .stream-outer ────────────────┐        ┌ .stream-outer ─────────────────────┐
│ [←]            [轻提示区]      │        │ [←]                                │
│  ┌ .stream-stage ──────┐  ❤  │        │   ┌ stage ────┐   ❤ ← rail 在 x523+ │
│  │ .scrim-top 120      │ 连播 │        │   │ 201.9×359 │  连播   黑场里      │
│  │ video contain       │ 链接 │        │   │           │  链接  不遮画面      │
│  │ .center-ind         │ 有声 │        │   └───────────┘  有声              │
│  │ .scrim-bottom 240   │      │        │  标题单行(178px)  3 / 42            │
│  │ 标题最多 2 行        │      │        │  ━━ progress ━━                    │
│  │ 胶囊 + 3 / 42       │      │        └────────────────────────────────────┘
│  │ .progress 3px/14px  │      │
│  ├─────────────────────┤      │
│  │ 结束条 48px（ended） │      │   ← .meta 首子元素，随标题行数自动上移
│  │ 已看完本队列 [重播][回到第一条] │
│  └─────────────────────┘      │
└───────────────────────────────┘
   ↕ 错误卡 = stage 正中卡片（与结束条是**两个不同槽位**）
```

层级（从下到上）：video → 封面 → scrim → 中央播放态 → 底部信息（含结束条）→ rail(3) → 进度条(4) → **错误卡(5)** → toast(950) → 返回(3)。

> **结束条与错误卡不在同一个槽位，别写成互斥的同一个元素**：
> - **结束条** = `.meta` 的第一个 flex 子元素（信息栏正上方，随标题行数自动上移），是"轻量提示"；
> - **错误卡** = stage 正中的卡片（`min(300px,78%)`），是"阻断态"，出现时隐藏 `.center-ind`。
> 两者不会同时出现（一个在 `ended`、一个在 `error`），但 DOM 里是两个东西，共用一个会写出位置错乱的 bug。

关键点：
- 中央状态指示只有三态，都由 `.center-ind` 承载：`paused` 显 play 三角**常驻**；`playing` 显 pause 图标 **500ms 后淡出（200ms）**；`loading` 显 play 图标 + 外圈细旋转环（design-spec §10.8）。**不要**另造 spinner 组件。
- **触发条件是「每次进入 `playing`」，不是「从 `loading` 进入 `playing`」**（这条曾被实现成后者，导致从暂停恢复时中央一直停在 play 图标上不消失 —— 因为恢复走的是 `paused → playing`，绕过了唯一的触发分支）。四条路径都必须闪 pause 500ms 再淡出：
  1. `loading → playing`（首次开播 / 重试成功）
  2. **`paused → playing`（点画面恢复）** ← 最易漏
  3. `ended → playing`（点「重播」/ 点画面重播）
  4. `switching → loading → playing`（切条后新条开播）
  
  写法上别用"前一状态等于谁"列举（列不全），用**「`playing` 且前一状态 ≠ `playing`」**一次覆盖；注意 `pause` 事件在切条/卸载时也会派发，靠 `destroying` 闸挡掉（§5.1）。
- **错误卡不许做成全屏黑幕，结束条不许做成中央卡片**：前者会遮住可操作的 rail，后者会遮住末帧让用户以为播放器坏了（design-spec §15.2 明令禁止）。
- 错误卡出现时 rail 与底部信息栏**保持可交互**（用户还能收藏/复制/切模式）。
- `data-no-wheel-switch` 只挂在 `.progress` 容器上。
- **手势绑 `.stream-outer`（纵向切条）**，但**「点画面暂停」绑在 `.stream-stage` 上**——横屏 rail 在 stage 外，绑 outer 会让点按钮时先冒泡成暂停。
- 帧动画发生在 `.stream-stage` 内部（`overflow:hidden`）。



---

## 12. 高风险交互与降级方案

| # | 风险 | 触发条件 | 降级方案 |
|---|---|---|---|
| H1 | iOS 自动播放被拦 | 首次进入、低电量模式、无用户手势 | 静音播放 → 仍失败则中央「轻点画面继续播放」（§9.1） |
| H2 | 代理不支持 Range / 无 `seekable` | Worker 未透传 `Accept-Ranges` | `loadedmetadata` 后检查 `video.seekable.length === 0` → 设 `seekable=false`，进度条置 `aria-disabled="true"`，拖动无效只显示时间，**且不尝试恢复进度**（避免一直卡在同一秒） |
| H3 | 拖动进度后视频报错 | 部分 CDN 上 seek 到未缓存区间失败 | 捕获 `error` → 记录 `lastGoodTime` → 重载并 seek 回 `lastGoodTime - 2`，toast「这段加载不出来，跳回来了」 |
| H4 | iOS 双击走原生全屏 | 无 `Element.requestFullscreen` | 提示「再双击退出全屏」，退出后重算 `H` 并恢复自定义 UI |
| H5 | 刷流中收藏被取消（`collect` 队列） | 用户在 `collect` 队列里点掉收藏 | **不从当前队列即时移除**（否则索引错位、画面突变）；只把爱心变空心，退出后下次进入 `collect` 才重建。当前条上给一行小字「已取消收藏，退出后不在收藏里」 |
| H6 | `list.json` 变更导致索引越界 | 数据缩短 | 越界 → 回索引 0（§4.2） |
| H7 | localStorage 被禁（隐私模式/满额） | `setItem` 抛异常 | `try/catch` 全包，降级为内存 Map，功能可用但不持久；favorites 仍工作于本次会话；**不弹提示**（用户无法处理） |
| H8 | 手势与系统边缘手势冲突 | 左侧 24px 起手、横向主导 | `x < 24px` 不接管；`|dy| <= |dx|*1.2` 时放弃并让浏览器滚动 |
| H9 | 快速连点收藏 | 双击爱心 | `toggleFav` 幂等，UI 乐观更新 + 事件回写；无需防抖（最终态一致） |
| H10 | 切条时下一条 404 | 目录数据与仓库不同步 | 重试 2 次后 `error` 态 + 「跳过这条」；连续 3 条都失败 → 顶部提示「好几条都打不开，可能是网络问题」并建议退出（不自动退出） |
| H11 | 后台标签页 `play()` 被冻结 | 切换 Tab 再回来 | E13/E14：被动暂停 + 回来主动恢复；恢复失败显示「轻点继续播放」 |
| H12 | 全屏下手势阈值失真 | 全屏后 H 变化 | `fullscreenchange` 重算 H/thresh；手势进行中延迟重算 |
| H13 | **白底素材上 hover 按钮消失 / hover 反而更差** | ① hover 写成替换 `background`；② 「聪明地」叠**白色** veil | ① 保留 `background-color: var(--s-glass)`，用 `background-image: linear-gradient(var(--s-glass-veil), …)` 叠层；② veil 必须是**暗色** `rgba(0,0,0,.14)`——叠白会让图标对比度从 3.47 掉到 **2.65:1**，比不 hover 更糟。这两种错法都只在白底素材上暴露，黑底素材验收全过也可能漏掉 → 必须用白底素材过一遍 |
| H14 | 横屏点 rail 触发暂停 | rail 在 stage 外、点画面暂停绑在 `.stream-outer` | 暂停绑 `.stream-stage`，切条绑 `.stream-outer`（§11.2） |
| H15 | 错误卡出现后无限自动重试 | 弱网 + 无上限重试 | 静默重试上限 2 次且出卡后完全不自动重试（§5.4） |
| H16 | 白底素材上 rail 标签读不清 | 11px 白字压纯白画面，合成对比度接近 1:1 | 标签必须坐 `--s-glass-label` 胶囊（16px 高），5.32:1；`text-shadow` 不算对比度（§8.3） |

---

## 13. 验收场景表

> Given/When/Then，每条都可手动复现。P0 = 必须全绿。
>
> **凡是有计算得到的数（宽度、坐标、行高合成、条宽这类），把算式和结果一起写。** 只写结果就只能"信"，写了算式才有人能验 —— 本轮实测：`--s-glass .46 / .58`、`--s-fav`、410×359 这些有表格可抄的**一处没错**；唯一错在数值上的 `条宽` 恰好是因为算了 `8+70+8+109+8` 才被抓出来。**先有算式，才有查错的可能。**
>
> **引用代码/他人文档时，锚点用「选择器 + 状态名」，行号只作辅助并注明版本。** 例：`§17.7-③ rail active 黑底素材`（`.rail-btn:active`，L857–861 / 3678 行版）。理由：**选择器是意图，行号是位置；位置会漂，意图不会。** 本轮所有"引用过期"的误判都出在把行号当锚点。同理，引用他人文档的节号/格号前先回文件读一遍，读不到就写「待核」。

| # | 优先级 | Given | When | Then |
|---|---|---|---|---|
| A1 | P0 | 目录已加载，共 42 条 | 点顶部【刷视频】 | 刷流层全屏打开，第 1 条开始播放，底部显示 `1 / 42`，焦点在层内，`#app` 不可 Tab 到达 |
| A2 | P0 | 停在 `cat:funny` 第 7 条后退出刷流 | 再次点同一分类的【刷该分类】 | 从第 7 条开始播（来源相同续播）；若改成点顶部【刷视频】则从第 1 条开始 |
| A3 | P0 | 刷流中第 10 条正在播放 | 上滑超过阈值（≥ `max(96, 0.18H)`） | 420ms 内旧帧上移 8% 淡出、新帧从 +8% 归位淡入；切换后 `index=11`、位置文案 `11 / 42`；**旧条资源已释放**——判据：全站只有一个 `<video>`，切换后 `video.currentSrc` 指向新条、`video.duration` 为新条时长（**不要**判 `src === null`：单实例复用下 unload 后立即被新 src 覆盖，永远不为 null） |
| A4 | P0 | 第 1 条正在播放 | 下滑超过阈值 | 橡皮筋最多跟手 32px，松手 260ms 回弹，toast「已经是第一条了」，不切换、`index` 仍为 0 |
| A5 | P0 | 模式 `sequence`，最后一条播放中 | 视频播完 | 停在末帧；中央出「重播」图标（play 三角）；**240ms 后信息栏上方**滑出结束条「已看完本队列」+「重播」(白底黑字)「回到第一条」(描边)，**中央不出卡片**；`vh.streamQueueIndex` 变 0；`vh.pos.<id>` 被删；点「重播」→ 本条从 0 重播且条收起；条不自动消失。**两个数是结构级、不许当像素偏差放过**：条高 **48**（= 8+32+8）、按钮高 **32**（不是 36：36 会让条宽从 203 涨到 ~215，且 8+36+8=52 撑破 48） |
| A6 | P0 | 模式 `loopSingle`，任意一条 | 视频播完 | `currentTime` 归 0 重播，不切条，`index` 不变，进度 key 不被删除，**不出结束条** |
| A7 | P0 | 模式 `stop`，队列中间第 20 条 | 视频播完 | 停在末帧，中央出重播图标；信息栏上方延迟 240ms 出结束条，说明文字是「这条播完了」（**不能**说"已看完本队列"，队列还没看完），主「重播」= 本条重播，不自动切下一条；`data-last="false"`、读屏念的也是这一句；`aria-label` 是「播放结束后的操作」（**不是**「队列播放完毕」） |
| A8 | P0 | 刷流第 5 条播放到 40s（共 3 分钟） | 按 Esc 退出后重新进入同一队列 | 从第 5 条开始（索引续），并从约 40s 续播，顶部轻提示「已续播 0:40」 |
| A9 | P0 | 收藏视图中有 3 条 | 在刷流里对第 2 条取消收藏 | 爱心变空心，顶部角标从 3 变 2（三处同步），当前队列不变、不跳条 |
| A10 | P0 | PC 1440×900，刷流已打开 | 滚轮向上快速滚动 5 次 | 只前进 1 条（420ms 冷却），无连跳；方向与「上滑=下一条」一致 |
| A11 | P0 | 375×812 手机 | 打开刷流并横屏再竖屏 | 返回箭头、4 个右侧按钮、底部信息、进度条均完整可见不被裁切；手势阈值仍准确 |
| A12 | P1 | 音量按钮为静音 | 点音量按钮 | 声音立即开启，toast「已开启声音」，`aria-pressed` 同步 |
| A13 | P1 | 第一条视频 404 | 加载 | 静默重试 2 次（全程无 toast、无卡片，只见封面+加载环）后出卡「这条视频加载失败了」+「重试」「跳过这条」；点「重试」→ 按钮变「重试中」+ 旋转环且禁用；点「跳过这条」进入下一条 |
| A14 | P1 | 视频加载超过 15s 未就绪 | 等待 15s | 显示「网速有点慢，这条还没加载出来」+「再等等」「跳过这条」；点「再等等」回到加载态并重置计时 |
| A15 | P1 | 系统开启「减少动态效果」 | 上滑切条 | 无位移动画，只有 160ms 交叉淡入；骨架屏无扫光；自动连播仍生效 |
| A16 | P1 | 键盘用户，焦点在层内 | 依次按 Space / ↑ / ↓ / M / ← / → / Esc | 分别：暂停、下一条、上一条、静音、-5s、+5s、退出；焦点在进度条上时 ↑↓ 仍切条、←→ 调进度 |
| A17 | P1 | 手机 812×375 横屏 | 打开刷流 | stage 201.9×359；**rail 在 stage 右侧黑场**（x 523–559、y 52–306，按钮 36/图标 20/间距 10），与底部信息栏（x 12–190、y 303–359）**零重叠**；标题单行完整可见（可用宽 **201.9 − 12 − 12 = 177.9 ≈ 178px**，即横屏 MQ 把 `.meta` 左右 padding 收到 `--sp-3` 后的值）；4 个按钮与返回箭头全部可点；点 rail 按钮不会误触发暂停。**前置条件见 M5**：MQ 内选择器必须与 base 同特异性，否则 padding 收不下来、只剩 ~110px |
| A18 | P1 | 一条**纯白背景**素材（如白底动画/PPT 录屏） | 打开刷流并 hover 各按钮 | 24px 白图标在 `--s-glass .46` 上仍可辨（3.47:1）；rail 标签在胶囊内可读（5.32:1）；**hover 时按钮不消失**（veil 叠色，非替换底色） |
| A19 | P1 | 浅色 + 深色主题 | 静态检查 CSS | 导航【刷视频】与错误卡「重试」两处都挂 `var(--s-brand-btn)`（`#0f6ae8`），hover 是 `#1a72ea`（**不是** `#4096ff`）；`[data-theme=dark]` 里**没有**覆盖 `--s-brand-btn*` 三个值；`--brand` 仍为 `#1677ff`/`#4d9bff` 且只出现在焦点环、进度条、描边、rail 数字这类非白字场景 |
| A20 | P1 | 任一素材，刷流层 | **静态检查 CSS 色值**（不靠截图，我们无稳定截图能力） | 刷流层选择器内不得出现「饱和度 > 60% **且** 明度 30–85%」的**硬编码**色值。**唯一豁免：收藏红家族**——`--fav`(`#ff2d55`/深色 `#ff4d6d`)、`--fav-soft`、`--s-fav`(`#ff2d55`)，凡声明名以 `--fav` / `--s-fav` 开头即判过（**按声明名认，不按颜色字面量认**）。状态色 `--ok` / `--s-ok` / `#30d158` / `#12b76a` / `#3ddc97` 不得出现在刷流层。检查范围：`.rail` / `.meta` / `.ended` / `.err` / `.progress` / `.center-ind` 及其子选择器 |

> **A20 的执行细节**（纯静态 3 步，给审查方用）
>
> 1. 去掉注释后，取 `.rail` / `.meta` / `.ended` / `.err` / `.progress` / `.center-ind` 六个块内的 `#` / `rgb(` / `hsl(` 字面量 → 得候选集
> 2. 从候选集里剔除「所在行的声明名以 `--fav` 或 `--s-fav` 开头」的项 → 剩余项逐个算 HSL，**不得同时满足 S > 60% 且 30% ≤ L ≤ 85%**
> 3. 再在这六个块内 grep `--s-ok` / `--ok` / `#30d158` / `#12b76a` / `#3ddc97` → 命中数必须为 **0**
> 4. **范围必须包含 JS 里的内联样式赋值**（`el.style.color = 'var(--s-ok)'` 这类）—— 第 1 条实测就踩到了：`--s-ok` 的声明在 `.stream`（六个块之外），真正违规的是 JS 把它用到复制成功的图标上。只扫 CSS 会漏
>
> **为什么按声明名判、不按 hex 白名单判**：深色主题的收藏红是 `#ff4d6d`，和浅色 `#ff2d55` 不是同一个字面量；而且刷流层用的是 `--s-fav`、卡片用的是 `--fav`，两套 token 两个前缀。若按字面量白名单判，深色主题下 rail 的已收藏红心会被自己判成违规色 —— **判据一旦误伤正确的值，就会被人顺手"修"坏**。
>
> **A18 对应的一条**：白底素材下 rail 图标是 `#ffffff`（S=0），本来就不在 A20 的射程内；A20 防的是「有人为了在白底上看得清，给它加个高饱和描边/加亮叠色」这类改动，不是防白色本身。
>
> **A20 不开「语义色白名单」**（这条别被后人放宽）：错误/成功这类语义色不该在刷流层另开一套 —— 刷流层本来就只允许一个强调色 `#ff2d55`（`--s-fav`）。实测踩过一次：错误卡图标用了 `#ffab3d`，被 A20 抓出来后，**正确方向是改设计（图标转 `#ffffff`，语义由文案 + 按钮承担），不是给 A20 加豁免**。判据一旦为语义色开口子，就等于允许第二套强调色，之后再出现 `#ffd60a`、`#34c759` 也会有人说"这也是语义色"。
>
> 已裁决的正确值：**刷流层错误卡图标 = `#ffffff`（`--s-text-1`），刷流层不设 `--s-warn`**；目录页 `--warn: #ffab3d` 不受影响（不同层，A20 不扫）。
>
> **判据按「作用域 + 令牌名」，不按 hex 全文件扫**：`--warn: #ffab3d` 在目录页深色主题里是**合法**的（对应 design-spec §17.6），按 hex 扫全文件会把它误杀；反过来，按 hex 白名单放行又会漏掉"换成合法主题即合规"这类擦边。**hex 是结果，作用域 + 令牌名才是意图。** 所以 A20 的扫描范围永远是「`.stream` 作用域内的声明 + 其后代选择器」，不进目录页。

### 13.1 附：机械检查项（不占 A 编号，审查时逐条跑）

这七条都是**一行命令能出结果**的，不靠肉眼、不靠截图。它们不是新需求，只是把正文里已经写死的判据换成可执行的验证动作 —— 正文写判据，审查做机械验证，两边不重复。

| # | 查什么 | 命令/动作 | 不合格的样子 |
|---|---|---|---|
| M1 | `.rail-btn:hover` 与 `.rail-btn:active` 两个规则体内部，有没有把玻璃底顶掉 | 白名单 **4** 项：`background-image`（值可为 veil 渐变或 `none`）/ `border-color` / `transform` / `transition`。**禁止 2 项**：`background:` 简写、`background-color:`。**不扫 base `.rail-btn` 规则** | ① 出现 `background:` 简写 → 复位 `background-image` 又改底色，白底素材按钮按下去"消失"；② 出现 `background-color:` → **单独写也会顶掉** `background-color: var(--s-glass)` 的 `.46`，白底素材图标从 3.47:1 掉回 2.33:1。第二种更隐蔽，因为看起来"只是改了个颜色"。两种都与 hover 那个 bug 同源 |
| M2 | 横屏媒体查询条件 | grep `@media` 中含 `orientation` 的那条，**按语义判、不按字符串顺序判**：必须同时含 `orientation: landscape` 与 `max-height` | `(max-height:480px) and (orientation:landscape)` 与 `(orientation:landscape) and (max-height:480px)` **都合格**，别按顺序比对。但出现 `max-width` 即不合格 → 横屏手机（812 宽）**不命中**，rail 仍挤在 stage 里；同时 480 宽的桌面窗口**误命中** |
| M3 | `100dvh` 是否有回落 | grep `100dvh`，确认**同一变量**在此之前已有一条 `100vh` 声明 | 要求**不要求相邻行**：design-spec §10.2 是三级堆叠（`--avail` 先 `calc(100vh…)`，再 `calc(100dvh…)`，再 `min(calc(100dvh…), 960px)` 加 PC 硬上限），中间夹着东西是正常的。只查"这条 `100dvh` 之前有没有同变量的 `100vh` 版本"。完全没有 → 老 Safari 整层高度 `0`（全屏黑屏），属"只在老设备炸"的类型 |
| M4 | localStorage 七键逐字比对 | grep `'vh.` 全部出现位置，键名以 `requirements.md` §7 为准 | `vh.pos` + `id` 必须是 `'vh.pos.' + id`（**点号在字符串里**）；拼成 `'vh.pos' + id` 会得到 `vh.posabc`，重进永远续播失败且**控制台不报错**。另六键：`vh.fav` / `vh.recent` / `vh.playMode` / `vh.streamQueueSource` / `vh.streamQueueIndex` / `vh.theme` |
| M5 | 横屏 MQ 里的选择器**特异性是否与 base 相同** | 逐个比对：base 若写成 `.stream .meta`（0,2,0），MQ 里必须也是 `.stream .meta`；把所有落在 MQ 内、但 base 带 `.stream` 前缀的选择器列出来核一遍 | **媒体查询不加权重**。base 用 `.stream .xxx` 而 MQ 用 `.xxx` 时，**MQ 整条静默失效**（无报错、样式就是不生效）。实测已踩：`.stream .meta{padding:0 76px}` 压掉横屏的 `.meta{padding:0 12px}`，横屏标题可用宽从 178px 掉到 ~110px。受影响的候选：`.rail` / `.rail-btn` / `.rail-btn svg` / `.rail-label` / `.meta` / `.meta-title` / `.meta-pill` / `.meta-pos` / `.btn-back` / `.center-ind-dot` / `.scrim-top` / `.scrim-bottom` / `.progress`（13 个） |
| M6 | 同名类在两层之间碰撞 | grep `\.meta\b` 与 `class="[^"]*\bmeta\b"`，确认目录页骨架屏行与刷流底部信息栏**不共用同一个类名** | 实测已踩：目录页骨架屏 `<div class="sk-line meta">`、刷流层底部信息栏 `.meta`，同名不同层。后果是任何"去掉 `.stream` 前缀"的简化都会让**没加载完的目录页整片偏移**。修法是骨架屏行改名 `sk-meta`（`.sk-line.sk-meta`），而不是让刷流层去迁就 |
| M7 | 代理层的 Range 缓存键是否按字节段分桶 | 读 `worker.js` 里构造缓存键的那一句，确认 Range 进的是**query 参数**而不是 `#` 片段；或直接 curl 同一 URL 两个不同 `Range` 头，比对 `Content-Range` 是否各自正确 | **URL 的 `#` 片段在 `Request` 构造时会被丢弃**。写成 `new Request(url + '#r=' + range)` 时，所有 Range 共用同一个缓存键 → 拖动进度条会拿到别的字节段（花屏 / 卡死 / 跳到错误位置）。这条在后端文件里，但它是播放链路的一环：`←→ ±5s`、点击拖拽、长按滑动三条路径全会中招。**症状识别**：如果看到「进度条时间是对的、画面是错的」，先查 M7 再查 seek 逻辑 —— 否则会误判成 `currentTime` 精度问题，去调一个不坏的变量 |

**M1 的唯一正确形态**（拿这一坨比对，比记"哪几个属性"快）：

```css
/* ✅ 合格：底色留在 base 的 background-color，hover/active 只叠 background-image */
.rail-btn{ background-color: var(--s-glass); background-image: none; }   /* base，不在 M1 射程 */

.rail-btn:hover{
  background-image: linear-gradient(var(--s-glass-veil), var(--s-glass-veil));
  border-color: rgba(255,255,255,.28);      /* 黑底素材上唯一改明度的 hover 反馈 */
  transform: scale(1.06);
}
.rail-btn:active{
  background-image: linear-gradient(var(--s-glass-veil-active), var(--s-glass-veil-active));
  border-color: rgba(255,255,255,.34);
  transform: scale(.98);
}
.rail-btn[disabled]:hover{ background-image: none; border-color: var(--s-glass-border); }  /* 也合格，background-image 允许 none */
```

```css
/* ❌ 不合格 ×2 —— 两条都会让白底素材上的玻璃底失效 */
.rail-btn:hover{ background: rgba(255,255,255,.18); }        /* 简写：复位 image + 改色 */
.rail-btn:hover{ background-color: rgba(255,255,255,.18); }  /* 单独写也顶掉 .46 */
```

> **M1 为什么值得单列**：黑底素材上 `:active` 的叠暗 veil 会让**底色**看不出变化，这是实现正确的正常表现（design-spec §17.7 第 3 条已写死"这是正确行为，不要改"）。但正因为它看起来"像没做"，下一个人最可能的动作是"顺手补个高亮" —— 一补就会把玻璃底整个顶掉。**M1 查的是这个回退，不是查设计。**
>
> **「看不出变化」只指底色，不指边框**（这条必须说清，否则审查会把"缺 border"当成"符合设计"）：黑底素材上底色恒为 `#000`，可见反馈只剩**两项** —— `border-color` 提亮（改明度）和 `scale`（改尺寸）。**`border-color` 不可省，因为它是两项里唯一改明度的**；`scale` 单独存在时区分度太弱。判据写成两句：
> - 底色看不出变化 → 正常，不要动
> - **边框看不出变化 → 不合格**。`hover` 少 `border-color`、`active` 少 `border-color`，都记 ✗
>
> 而且 `prefers-reduced-motion` 让 `border-color` 变成**唯一改变明度**的反馈：reduced 规则只把 `transition-duration` 压到 `.01ms`（关"过程"、不关"终态"），`scale(1.06)` / `scale(.98)` 的**值仍然生效**，只是瞬间到位。所以 reduced 用户看到的是「瞬间放大/缩小 + 边框提亮」。**`scale` 在、但不是理由** —— 它只改尺寸不改明度，黑底上区分度弱；`border-color` 是唯一改明度的那个。
>
> ⚠️ 别把这条读成"那我把 border 加粗到 2px"：`border-color` 用规范值即可（hover `.28` / active `.34`），**加粗会破坏玻璃质感**。缺了要补，不是有了要加重。
>
> 附带一条观察：现版实现的 reduced 块里额外写了 `.rail-btn:hover{ transform: none }` —— 规范侧并没有这条（只压时长）。它把 `scale` 也一并关掉了，属实现自加。不算缺陷，但要知道**在这一版实现里 reduced 用户的 rail 反馈真的只剩 border**。
>
> **§17.7-③（黑底 active）的判法要单独说清**，它和 ① 的错法正好相反：① 是"做得太多"（叠白纱），③ 是"看起来什么都没发生，于是被改成加亮"。
>
> - **不要判「有没有 `border-color`」**，判「黑底上按下**是否可感知** + **是否有第二条通道**」。现版 `.rail-btn:active` 有 `border-color: .34` + `scale(.98)`，**过**。
> - 数值备查（黑底素材，`border` 合成后对 `#000` 的对比度）：默认 `.10` → `#1A1A1A` ≈ **1.21:1**；active `.34` → `#575757` ≈ **2.90:1**。
> - **2.90:1 低于 3:1 不算缺陷**，理由两条：① WCAG 1.4.11 管的是"识别控件所必需"的边界，这个按钮黑底上靠**白色图标**识别（21:1），边界只是玻璃质感的装饰，默认态本来就故意只有 1.21:1；② active 是**瞬态按压反馈**（约 100ms），不是常驻状态标识，且有 `scale` 第二通道。
> - **禁止把 `border` 提到 `.5` 去凑 3:1**：那会让每次按下闪一圈亮环，破坏玻璃质感；而且只提 active、默认态不动，等于"单点合规 + 前后不一致"，比现在更差。**判据不能被"凑够 3:1"的直觉带跑。**
>
> **M1 的三条边界**（防止机械判据误伤合法写法）：① `transition` 在 base 里写还是搬进 `:hover` 里写都合法，白名单必须含它；② `background-image: none` 是 `.rail-btn[disabled]:hover` 的正当用法，不算违规；③ **base 规则不扫** —— base 里 `background-color: var(--s-glass)` 正是正确写法，扫进去只会制造噪音。

---

## 附：与视觉 / 前端的接口约定

| 我方提供 | 交给前端 | 交给视觉 |
|---|---|---|
| 状态机与事件表（§1） | 直接映射到 `state` 变量 + `switch`，7 个状态一个都不许合并 | 已补齐（§10.11 结束条 / §10.12 错误卡 / §10.13 声音气泡 / §10.14 横屏） |
| 全部文案（§7） | 常量表 `TEXT = {...}`，不硬编码在逻辑里 | 文案层级已由 §10.11/10.12 的卡片结构承载；错误码改中文、放 `data-err`（§7.2 末段） |
| 动效参数（§2.4） | `UX` 常量 + `var(--dur-3/4)`；`DAMP`/`THRESH_RATIO`/`EDGE_MAX` 与 design-spec §10.9 双写，改必同步 | 已对齐：0.55 / 18%+96 / 32px / 260ms / 420ms |
| a11y 标注（§8.2） | 直接抄 HTML 片段 | 对比度已按纯白素材重算并改 token（§8.3 表）；焦点环刷流内用白环 |
| 断点表（§10） | `H` 取自 `stage.clientHeight`，不写死；媒体查询 4 组（含横屏 `orientation+max-height`） | 横屏 rail 外挂方案已采纳（§10.14），无缺口 |
| 高风险清单（§12） | H13/H14/H16 是"只在白底素材/横屏才暴露"的三条，验收必须专门跑 A17+A18 | — |

### 视觉稿缺口清单

~~全部补齐~~（2026-12-01 由 visual 补：§10.11 结束条、§10.12 错误卡、§10.13 声音气泡、§10.14 横屏）。
与视觉稿仍有**两处刻意的差异**，前端按本文件执行，不要按视觉稿：

1. **错误卡副文案**：视觉稿写 `错误码 MEDIA_ERR_SRC_NOT_SUPPORTED`，本文件改为中文（「文件格式不支持」/「网络中断」），错误码进 `data-err`（§7.2 末段）。
2. **静默重试**：视觉稿 §10.12 的「自动重试不做」= 出卡后不自动重试；出卡**之前**仍有 2 次静默重试（0/800/2000ms，用户无感），见 §5.4 的两列表。

4. **横屏降级稿**（812×375）：rail 4 项 + 底部信息单行如何共存。


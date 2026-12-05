# 竖屏视频站 · 目录 + 刷流（纯静态单文件）

一个文件（`index.html`）搞定两套浏览模式：

- **目录模式**：分类卡片网格、搜索、收藏、折叠、最近观看、明暗主题。
- **刷流模式**：9:16 竖屏播放器，上下滑动切条，三种播放模式，进度条可拖。

零构建、零依赖、零 CDN。视频走 **GitHub raw + Cloudflare Worker 代理**，页面本体丢 Cloudflare Pages 即可。

---

## 1. 部署 4 步

### 第 1 步：把仓库放到 GitHub

把本目录整体推到 GitHub（Pages 与 Worker 共用同一个仓库）：

```
your-repo/
├── index.html          ← 页面本体（内联 CSS + JS）
├── list.json           ← 视频清单（前端唯一数据源）
├── _headers            ← Pages 缓存策略
├── assets/             ← 封面 svg
├── video/              ← 视频文件（也可以只放清单、视频走别的仓库）
├── worker.js           ← Worker 源码（不需要被 Pages 托管）
├── wrangler.toml
└── README.md
```

> 仓库根必须有 `index.html` 与 `list.json`，Pages 才能直接当站点跑。

### 第 2 步：部署 Worker（视频代理）

```bash
npm i -g wrangler
wrangler login
cd your-repo
wrangler deploy            # 部署 worker.js
```

`wrangler.toml` 里改三处：

```toml
[vars]
GH_OWNER  = "你的 GitHub 用户名"
GH_REPO   = "你的仓库名"
GH_BRANCH = "main"
ALLOW_ORIGIN = "https://你的-pages-域名.pages.dev"   # 或 "*"
REFERER_ALLOW = ""                                    # 空 = 不防盗链
```

私有仓库再补一条密钥：

```bash
wrangler secret put GH_TOKEN      # 粘贴 GitHub Personal Access Token（只读即可）
```

部署完成后会拿到形如 `https://video-proxy.<你的子域>.workers.dev` 的地址，先用它自测：

```bash
curl -I https://video-proxy.xxx.workers.dev/health
curl -I -H "Range: bytes=0-1023" https://video-proxy.xxx.workers.dev/video/demo-01.mp4
# 期望：HTTP/2 206 + Accept-Ranges: bytes + Content-Range: bytes 0-1023/...
```

### 第 3 步：部署 Pages（页面本体）

Cloudflare Dashboard → Pages → Create project → 连到同一个仓库：

| 项 | 值 |
|---|---|
| Framework preset | None |
| Build command | （留空） |
| Build output directory | `/` |

推上去就上线了。预览地址与自定义域名都会自动带 `_headers` 的缓存策略。

### 第 4 步：把页面指向 Worker

有两种方式，任选其一：

1. **写死**：打开 `index.html`，最上面第二十行左右：

   ```js
   const API_BASE = '';   // ← 填 https://video-proxy.xxx.workers.dev
   ```

2. **不改代码**（推荐，方便随时换）：首次访问带上参数，地址会被记住并自动从 URL 清掉：

   ```
   https://你的站点/?api=https://video-proxy.xxx.workers.dev
   ```

   它会写进 `localStorage['vh.api']`，之后每次启动优先读这个值。

> **`API_BASE` 留空也能跑**：此时播放地址与封面都按相对路径解析（`./video/demo-01.mp4`），本地起个静态服务器就能预览。只要视频文件在 Pages 同域里，留空是完全可用的生产配置；只有当视频体积大、想省 Pages 流量时才需要 Worker。

---

## 2. 仓库目录规范

| 路径 | 作用 | 缓存 |
|---|---|---|
| `index.html` | 页面（唯一交付物，内联一切） | `no-cache` |
| `list.json` | 视频清单 | `public, max-age=60` |
| `assets/cover-N.svg` | 示例封面 / 兜底占位封面 | 长缓存 |
| `video/*.mp4` `video/*.webm` | 视频文件 | 长缓存 + `Accept-Ranges` |
| `_headers` | Pages 响应头 | — |
| `worker.js` / `wrangler.toml` | Worker 代理 | — |

**关于仓库里的示例素材**：`video/demo-01~03.webm` 是本项目自制的 9:16 测试片段（20s / 8s / 15s，VP8 编码，无版权问题，画面里带色块、计时和进度条，方便肉眼确认「播放 / 切条 / 拖动」是否正常）。要换成真实内容：把文件丢进 `video/`，改 `list.json` 的 `path` / `duration` / `size` 即可。生产内容建议用 **H.264 MP4**（Safari 兼容性最好）；WebM/VP8 在 Chrome / Edge / Firefox 与 Safari 14.1+ 都能播，iOS 16 及更早版本不支持。

约定：

- `index.html` **不引任何外部文件**，没有 `<link>`、没有 CDN、没有字体文件。要换主题色只改 `<style>` 里的 `:root` token。
- 视频与封面可以用子目录（`video/funny/001.mp4`），`list.json` 里写相对仓库根的路径即可。
- 大视频建议单独开一个仓库，`GH_REPO` 指向它，避免 Pages 仓库膨胀。

---

## 3. 封面匹配规则（重要）

前端按下面顺序找封面，**任一跳失败自动降级，最终一定落到占位图，绝不出现碎图**：

```
1. list.json 里的 cover 字段（若有）
2. 与视频同名的 .jpg
3. 与视频同名的 .png
4. 与视频同名的 .webp
5. ./assets/cover-1.svg（最终占位）
```

细则：

- `cover` 以 `http` 开头 → 直接使用，**不走代理**（适合图床/外链）。
- `cover` 是相对路径 → 和视频一样走 `API_BASE`（配了 Worker 时）或 `./`。
- `cover` 留空 → 从 `path` 去掉扩展名拼 `同名.jpg / .png / .webp`。
- 占位图 `assets/cover-1.svg` 必须存在（本仓库已带）。

例：

```json
{ "path": "video/funny/001.mp4", "cover": "video/funny/001.jpg" }
{ "path": "video/funny/002.mp4" }
```

两条都会正常出图：第一条直读 `.jpg`，第二条自动试 `.jpg/.png/.webp`。

---

## 4. `list.json` 字段说明

```json
{
  "site": "笑一笑视频库",
  "updated": "2026-12-01T12:00:00+08:00",
  "categories": [
    {
      "key": "funny",
      "name": "搞笑日常",
      "videos": [
        {
          "id": "funny-001",
          "title": "标题文字",
          "path": "video/funny/001.mp4",
          "cover": "video/funny/001.jpg",
          "duration": 42,
          "size": 5242880
        }
      ]
    }
  ]
}
```

| 字段 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `site` | 否 | string | 站点名，会写入导航与 `<title>` |
| `updated` | 否 | string | 更新时间，仅备注用途，界面不展示 |
| `categories[].key` | 是 | string | 分类标识，**唯一**，刷流来源 `cat:<key>` 用它；不要含空格与冒号 |
| `categories[].name` | 是 | string | 分类显示名，参与搜索匹配 |
| `categories[].videos` | 是 | array | 该分类下的视频，顺序即刷流顺序 |
| `videos[].id` | 是 | string | 全局唯一，收藏/进度/最近观看的键 |
| `videos[].title` | 是 | string | 卡片标题（两行截断），参与搜索匹配 |
| `videos[].path` | 是 | string | 仓库内相对路径或完整 `http(s)` 地址 |
| `videos[].cover` | 否 | string | 见上一节封面规则 |
| `videos[].duration` | 否 | number | 秒。只用于时长角标与卡片进度条比例；播放器真实时长始终读媒体元数据 |
| `videos[].size` | 否 | number | 字节。只用于卡片上的 `5.0 MB` |

> `duration` / `size` 缺失时角标不渲染、大小空一行，功能不受影响。它们不和视频文件强校验，写个近似值即可。

**`index.html` 用到的 localStorage 键**（清缓存会丢收藏与进度）：

| 键 | 值 |
|---|---|
| `vh.fav` | 收藏 id 数组 |
| `vh.pos.<id>` | 单条观看进度（秒） |
| `vh.recent` | `[{id, at}]`，最多 24 |
| `vh.playMode` | `sequence` / `loopSingle` / `stop` |
| `vh.streamQueueSource` | `all` / `cat:<key>` / `collect` / `search:<kw>` |
| `vh.streamQueueIndex` | 上次刷流停留索引 |
| `vh.theme` | `light` / `dark` |
| `vh.api` | Worker 地址（`?api=` 写入） |

---

## 5. 常见问题

**Q1. 打开是空白 / 骨架屏一直转？**

九成是把 `index.html` 直接双击用 `file://` 打开了。`fetch('./list.json')` 在 `file://` 下被浏览器拦掉。用任意静态服务器：

```bash
npx serve .            # 推荐：自带 Range 支持，进度条能拖
python -m http.server 8791   # 能用，但见下面这条注意事项
```

> **`python -m http.server` 不支持 Range 请求**，浏览器会把视频判定为「不可 seek」：进度条会变成不可拖、拖动提示「这条暂时拖不动进度」，并且不续播。这是本地服务的限制，不是页面 bug——线上 Pages + Worker 都支持 Range，功能正常。要本地验证拖动，用 `npx serve .` 或任何支持 `Accept-Ranges` 的服务器。

**Q2. 视频能加载但拖不动进度条？**

Worker 没透传 `Range`。检查两件事：

1. `worker.js` 是否把请求的 `Range` 头带给了上游（本仓库已实现）；
2. `curl -I -H "Range: bytes=0-1023" <worker>/video/xxx.mp4` 是否返回 `206` + `Content-Range`。

如果代理不支持 Range，前端会自动降级：进度条置为不可拖、`aria-disabled="true"`，拖动时提示「这条暂时拖不动进度」，并且**不会尝试续播**（避免一进去就卡在同一秒）。

**Q3. 视频 403 / 404？**

- 403：私有仓库没配 `GH_TOKEN`，或 `REFERER_ALLOW` 白名单把当前域名挡了（空 Referer 也会被挡）。
- 404：`GH_OWNER` / `GH_REPO` / `GH_BRANCH` 写错，或 `list.json` 里的 `path` 与实际文件不一致（注意大小写，GitHub 路径区分大小写）。

**Q4. iOS 上没声音？**

iOS 的策略是「没有用户手势不许出声」。进入刷流时页面会**先静音自动播放**，然后在音量按钮左侧弹出气泡「轻点右侧喇叭，开启声音」。点一下即可。这是浏览器的限制，不是 bug；声音偏好只在本次会话内记住，不写 localStorage，避免下次冷启动「记得有声却播不出来」。

**Q5. 换一整套配色怎么做？**

只改 `index.html` 顶部 `<style>` 里的 token：`:root`（浅色）、`[data-theme="dark"]`（深色）、`.stream`（刷流层）。组件里没有写死颜色（除刷流层的白色玻璃与收藏红，这两组是设计规范定死的）。

**Q6. 想加/删分类，要不要改代码？**

不用。只改 `list.json`：加一个分类对象就会多一个区块与一个快捷标签；`categories[].videos` 为空时该分类不渲染。

**Q7. 收藏和进度存在哪，换设备会同步吗？**

都存在浏览器 `localStorage`，**不同步**，清站点数据即丢。这是纯静态方案的取舍：没有账号体系就没有跨设备数据。

**Q8. 支持多少条视频？**

前端是一次性全量渲染（无虚拟滚动）。几百条以内很流畅；上千条建议改成按分类懒渲染。

---

## 6. 验收自查

本地起服务后，用下面两个尺寸各过一遍：

| 视口 | 检查点 |
|---|---|
| 1440×900 | 4 列卡片、无裁切；刷流 stage 452×804 居中；右侧按钮不进标题区 |
| 375×812 | 2 列卡片、标签可横滑且右端有渐隐；刷流 stage 375×667；四个右侧按钮 + 返回 + 进度条全部可见 |
| 812×375（横屏） | 右侧按钮搬到 stage 外的黑场里（不遮画面），标题单行 |

刷流操作：上滑下一条、下滑上一条、空格暂停、↑↓ 切条、←→ 调 5 秒、M 静音、Esc 退出；滚轮上滚 = 下一条（420ms 冷却，不会连跳）。

---

## 7. 看着像 bug、其实是设计（改之前先读这一节）

下面四条是「后人顺手优化」最容易改坏的地方，每条都说明了为什么现在是对的：

| # | 现象 | 为什么是对的 |
|---|---|---|
| 1 | `.rail-btn:active` 在纯黑画面上几乎看不出底色变化 | 暗 veil 叠纯黑等于不变，这是正确的。按压反馈由 `border-color`（`.34`，合成 `#575757`）+ `scale(.98)` 承担。**不要**把 border 提到 `.5` 去凑 3:1——那会让每次按下闪一圈亮环，破坏玻璃质感 |
| 2 | `#btnFav[aria-pressed="true"] + .rail-label` 里的 `background:rgba(0,0,0,.58)` 与 `--s-glass-label` 同值，看着冗余 | 价值在**特异性**：这条选择器优先级更高，保证「已收藏」翻白态下标签不被后续规则覆盖。删了会出问题 |
| 3 | `.ended-bar` 不写 `width:203px`，宽度随内容 | 203 是对账推导值。写死会在系统字体放大/回退字体时裁字。用 `align-self:flex-start` + `max-width:100%` 内容撑开 |
| 4 | 收藏按钮翻白后，它下面的标签仍是白字，没有跟着变黑 | 标签底是独立深胶囊 `rgba(0,0,0,.58)`（5.32:1），并不在按钮底色上，不受翻白影响。**不要**"顺手"把标签也改黑 |

一句话记法：**白底素材靠 veil，黑底素材靠 border + scale，两条通道镜像**——提亮 border 救不了白底，叠 veil 救不了黑底。

另外三条同类的硬约束：

- 媒体查询里覆盖刷流层样式时，选择器**必须带 `.stream` 前缀**（`.stream .meta` 而不是 `.meta`）。媒体查询不增加特异性，少一层前缀会被 base 规则静默压掉，横屏/桌面降级整体失效且不报错。
- 玻璃按钮的 hover/active **只允许** `background-image`（叠暗纱）+ `border-color` + `transform`。禁止 `background:` 简写与 `background-color:` 覆盖——后者只顶掉底色、暗纱还在，肉眼只是"淡了一点"，但白底素材上的对比度会从 3.47:1 掉到 2.33:1。
- `.stream .meta` 的 `pointer-events:none` **必须保留**（靠 `.meta > *` 给子元素恢复 auto）。删掉后整条 82px 高的信息栏会变成点击拦截层，画面下半部分点空白处不再暂停。

---

## 8. 视频放 GitHub 仓库时的 6 个硬约束

本项目的默认部署形态就是「页面在 Pages、视频在 GitHub、中间由 Worker 补 Range 与 CORS」。这套形态能用，但有 6 条边界必须知道，否则上线后会在特定场景翻车：

| # | 约束 | 后果 / 应对 |
|---|---|---|
| 1 | **单文件 ≤100 MiB**（GitHub 硬限），>50 MiB 会给警告 | 长视频先压缩到 720p / 2–4 Mbps；超限就切片（`001-1.mp4`…），每片单独一条 `list.json` 记录 |
| 2 | **`raw.githubusercontent.com` 的 Range 支持必须实测** | `curl -I -H "Range: bytes=0-1023" <worker 域名>/video/001.mp4`：返回 `206` 才算通过。如果返回 `200` 全量，说明上游忽略了 Range，此时拖动进度条会卡在「全文件下载完」之后，体验很差——这种情况请改用 R2/OSS（路线 B） |
| 3 | **边缘缓存 24 小时后才失效** | Worker 对视频回 `max-age=86400`。替换同名文件后 24 小时内仍然播旧内容。**文件名带内容哈希**（`001-a1b2c3.mp4`）或部署后手动 purge，否则会以为「上传没生效」 |
| 4 | **公开仓库 = 视频可被任何人直链** | `REFERER_ALLOW` 只能防君子（Referer 可伪造），且开启后空 Referer 会被 403，分享链接会挂。真要防盗，用 R2 + 签名 URL |
| 5 | **`ALLOW_ORIGIN` 不要带结尾斜杠** | 填 `https://x.pages.dev`（无 `/`）。填错的表现是「本地能播、线上全黑」，且控制台会给 CORS 报错 |
| 6 | **Worker 免费额度 10 万请求/天** | 每条 Range 请求是独立缓存键，用户反复拖动会产生多次请求。小站完全够用；量大了给 `list.json` 和视频加长缓存、或换 R2 |

### 这个形态的完整命令（GitHub + Worker + Pages）

```bash
# 1. 建仓库并推代码（视频一起推，或之后单独推 video/）
gh repo create video-stream --public --source=. --remote=origin --push

# 2. 部署 Worker（wrangler.toml 里 GH_OWNER/GH_REPO 已按你的账号填好）
npm i -g wrangler
wrangler login
wrangler deploy
# 输出形如 https://video-proxy.<你的子域>.workers.dev

# 3. 自测 Range 是否真的通（这一步不过，别急着上线）
curl -I -H "Range: bytes=0-1023" https://video-proxy.<子域>.workers.dev/video/demo-01.webm

# 4. 把 Worker 域名写进页面
#    index.html 第 1501 行：const API_BASE = 'https://video-proxy.<子域>.workers.dev';
#    想先试用不写死，也可以在网址后面加 ?api=https://video-proxy.<子域>.workers.dev

# 5. 部署页面（Worker 文件不参与 Pages 托管，但留在仓库里无妨）
wrangler pages deploy . --project-name=xiaoyixiao
```

---

## 9. 当前采用的形态：raw 直连（不用 Worker）

实测 `raw.githubusercontent.com` 对**公开仓库**原生返回 `206 Partial Content` + `Content-Range` + `Accept-Ranges: bytes` + `Access-Control-Allow-Origin: *`，也就是说 Range 拖拽与跨域都不需要 Worker 中转。

```
$ curl -I -H "Range: bytes=0-1023" https://raw.githubusercontent.com/9llll/mp4/main/video/demo-01.webm
HTTP/1.1 206 Partial Content
Content-Range: bytes 0-1023/1234950
Accept-Ranges: bytes
Access-Control-Allow-Origin: *
```

所以页面里只要一行：

```js
const API_BASE = 'https://raw.githubusercontent.com/9llll/mp4/main';
// 视频地址自动拼成 API_BASE + '/video/xxx.webm'
// list.json 仍从站点自身读取（Pages 同域），不依赖 API
```

`worker.js` / `wrangler.toml` 保留在仓库里，作为「要用自有域名、要边缘缓存策略、要防盗链」时的可选升级路径——换 `API_BASE` 一行即可切换，也可以用 `?api=https://...workers.dev` 临时试。

**代价**：raw 有速率限制（单 IP 约每小时数千请求），且不带自定义缓存头。个人站点足够；流量大了再切 Worker 或 R2。

---

## 10. 上传即生效（不用手改 list.json）

仓库里放了 GitHub Actions：**只要往 `video/` 推视频，`list.json` 会自动重建并提交**，Pages 随后自动重新部署。

### 命名约定

```
video/
├── 搞笑日常/                 ← 目录名 = 分类名（中文直接用）
│   ├── 我妈以为我换了个儿子.mp4   ← 文件名 = 标题（中文直接用）
│   ├── 我妈以为我换了个儿子.jpg   ← 同名图片 = 封面（可选）
│   └── 楼下大爷的广场舞.mp4
└── 影视剪辑/
    └── 三分钟看完一部老片.mp4
```

- **文件放在 `video/` 根下** → 归到「未分类」
- **支持** `.mp4` `.webm` `.m4v` `.mov`
- **封面**：同目录同名 `.jpg/.jpeg/.png/.webp`，没有就用 `assets/` 里的渐变占位图轮换
- **时长**：由 runner 上的 `ffprobe` 读取；读不到写 0（前端显示 0:00，不影响播放）
- **排序**：按该文件最后一次提交时间倒序，新传的排在前面
- **已存在的条目**：你手工改过的 `title` / `cover` / `id` 会被保留，不会被自动生成冲掉

### 触发方式

| 触发 | 说明 |
|---|---|
| 推送到 `video/**` | 自动重建 `list.json` 并 bot 提交（commit 带 `[skip ci]`，不会循环触发） |
| 改 `scripts/build-list.mjs` | 同样触发，方便调规则 |
| 手动 | Actions 页 → `build-list` → Run workflow |

### 注意

- 视频建议 **H.264 MP4**（Safari 全版本可播）；WebM 在 iOS 16 及更早播不了
- 单文件 ≤100 MiB（GitHub 硬限）
- 提交后 raw 有 **最长约 5 分钟缓存**，视频改名/替换不会立刻生效；`list.json` 本身由 Pages 同域提供（不走 raw），部署完成即生效
- 文件名即标题、目录名即分类，**不建议事后改文件名**（会换 `id`，收藏与进度记录会对不上）

---

## 11. 私人音乐云盘（music.html）

和视频站同一个仓库、同一套「上传即生效」，MP3 直接放 GitHub。

### 放哪里 / 怎么命名

```
music/
├── 周杰伦/                     ← 歌手（也可以是「文件夹」）
│   └── 范特西/                 ← 专辑
│       ├── 01 简单爱.mp3
│       ├── cover.jpg           ← 专辑封面（可选，cover/folder/专辑名 都能识别）
│       └── 02 双截棍.mp3
└── 陈奕迅 - 十年.mp3           ← 不放歌手目录时，用「歌手 - 歌名」命名
```

- **支持** `.mp3` `.m4a` `.aac` `.flac` `.wav` `.ogg` `.opus`
- **分类** = 一级目录（歌手）；**专辑** = 二级目录；**歌名** = 文件名
- 不放歌手目录时，写 `歌手 - 歌名.mp3`，会按第一个 `-` 拆开
- 封面：同名图片 > `cover.*` > `folder.*` > 专辑名图片；都没有就用渐变色块 + 首字
- 时长由 runner 的 `ffprobe` 读取；读不到显示 `--:--`，不影响播放

### 页面能力

界面是**云盘管理台**形态：深色顶栏 + 左侧容量与分类 + 面包屑 + 专辑头卡 + 批量工具栏 + 数据表格。

| 模块 | 内容 |
|---|---|
| 布局 | 桌面：深色顶栏 / 236px 左栏 / 主区 / 底部播放条；移动端（≤900px）：左栏收起，表格降级为卡片行，播放条只留左信息 + 三键 |
| 左栏 | 空间占用条（真实统计 `size` 之和）、橙色上传按钮、全部/歌手/专辑/文件夹/收藏（带实时计数） |
| 面包屑 | `私人云盘 / 全部歌曲`，进入专辑后变 `专辑 / 歌手 / 专辑名`，移动端另有「返回」 |
| 专辑头卡 | 封面 + HIRES 角标、标题（带编辑图标）、作者、发行时间/曲目数/总时长/体积/歌手数、分类标签、排序 / 播放全部 / 分享 |
| 工具栏 | 全选（联动）、重命名、移动、复制链接、下载、删除、编辑作品信息；勾选后显示「已选 N 项」 |
| 表格 | 序号、封面、音乐标题（下方显示仓库内路径）、艺术家、格式、大小、时长、收藏；当前播放行整行浅橙底 + 跳动音柱 |
| 网格视图 | 歌手圆形头像卡、专辑方形封面卡（右上角曲目数角标）、文件夹图标卡 |
| 搜索 | 歌名 / 歌手 / 专辑 实时过滤（160ms 防抖） |
| 播放条 | 封面（点击展开全屏）、标题、进度、模式/上一首/播放/下一首/收藏、音量、队列 |
| 全屏播放 | 封面模糊铺底 + 大封面、标题歌手、可拖进度、五键控制、队列数 |
| 播放模式 | 顺序（列表循环）/ 单曲循环 / 随机 |
| 记忆 | 主题、音量、播放模式、收藏、上次播放的曲目与进度（`localStorage: mu.*`） |
| 系统集成 | Media Session（锁屏 / 蓝牙 / 耳机键的播放暂停与上下曲）、`Space` 播放暂停、`←→` ±5 秒、`↑↓` 音量、`F` 收藏、`Esc` 关闭弹层/收起全屏/清空勾选 |
| 深色模式 | 顶栏月亮按钮，跟随 `mu.theme` 记忆；两套 token 独立，不改结构 |

### 能做什么、不能做什么

这个页面**没有后端**，文件真身都在 GitHub 仓库里。能做的都做真了，不能做的按钮直接置灰并在 `title` 里说明去处：

| 动作 | 状态 | 说明 |
|---|---|---|
| 全选 / 单选 | 真 | 联动表头、显示已选计数 |
| 复制链接 | 真 | 复制选中的（未选则首条）绝对直链，走 `clipboard` 并带 `execCommand` 兜底 |
| 下载 | 真 | 用 `a[download]` 逐条触发，一次超过 8 首会提示先勾选 |
| 排序 | 真 | 默认 / 标题 / 歌手 / 时长 / 大小 五档循环 |
| 播放全部 / 分享 | 真 | 按当前筛选结果组队列；分享复制当前视图直链 |
| 重命名 / 移动 / 删除 | 置灰 | 要动仓库目录，只能在 GitHub 操作，按钮 `title` 直接写明 |
| 上传音乐 | 弹层说明 | 打开 GitHub 上传页，并写清目录约定、生效时间、100 MiB 上限 |


### 音频走哪里

默认 **同源相对路径**（`./music/...`），由 Pages 直接托管：支持 Range、没有 CDN 缓存延迟、也不需要跨域。
音频单文件若超过 Pages 的 25MiB 限制，把 `music.html` 里的 `AUDIO_BASE` 改成 raw 前缀即可：

```js
var AUDIO_BASE = 'https://raw.githubusercontent.com/9llll/mp4/main';
// 或临时用 ?base=https://raw.githubusercontent.com/9llll/mp4/main
```

> 视频仍走 raw（体积大、超过 Pages 单文件限制），音乐与视频各自独立配置，互不影响。

### 「上传了但前端看不到」怎么排查

先分清是**没扫到**还是**被缓存挡住**。这两件事看起来一模一样，处理方式完全不同。

**第一步：看清单里到底有没有**

```
https://raw.githubusercontent.com/9llll/mp4/main/music.json
```

搜一下你的歌名。三种结果：

| 情况 | 说明 | 下一步 |
|---|---|---|
| 清单里有 | Actions 跑过了，文件也扫到了 | 纯前端缓存问题，见下面「已经做了的防护」 |
| 清单里没有，但仓库里有文件 | Actions 没触发或失败了 | 去 Actions 看最近一次 run，红色就看日志 |
| 仓库里也没有文件 | 上传没成功 | 重传，注意别传到 `music/` 外面 |

**第二步：Actions 有没有跑**

`Settings → Actions` 或仓库页 `Actions` 标签。只有 push 到 `music/**`、`video/**`、`scripts/**`、workflow 文件才会触发。跑一次约 20–40 秒。

**已经做了的防护（v3 起）**

三层一起上，正常路径下上传完点一下就能看到：

| 层 | 做法 | 作用 |
|---|---|---|
| CDN | `_headers` 里 `/music.json`、`/list.json` 改 `Cache-Control: no-cache` | 每次请求都回源验证，ETag 命中走 304，不会被 60 秒缓存挡住 |
| 请求 | `fetch(url, { cache:'no-store' })` + `?t=` 时间戳 | 绕过浏览器内存/磁盘缓存，一定拿到磁盘上的最新清单 |
| 交互 | 顶栏刷新图标、工具栏「刷新曲库」、切回页面自动重拉 | 手动兜底 + 切回来就自动更新，不用记快捷键 |

页面右上角会显示「曲库更新于 刚刚 / 3 分钟前」。**如果这个时间一直很新、但你就是看不到新歌，那问题不在缓存，而是清单里真没有** —— 回到第一步。

> 注意：`/music/*` 和 `/video/*` 是 `immutable` 长缓存（按文件名寻址）。**覆盖上传同名文件不会更新**，要让改动生效请换文件名，或等缓存过期。清单不会受这个影响。

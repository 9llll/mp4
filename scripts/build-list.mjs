#!/usr/bin/env node
/**
 * 扫描 video/ 目录，自动生成 list.json
 *
 * 约定（把视频丢进仓库就生效）：
 *   video/<分类目录>/<标题>.mp4   → 分类名 = 目录名，标题 = 文件名（支持中文）
 *   video/<标题>.mp4              → 归到「未分类」
 *   同名 .jpg/.jpeg/.png/.webp    → 作为该视频封面，没有就用 assets 占位图轮换
 *
 * 已存在 list.json 中 path 相同的条目：保留人工改过的 title / cover / id，
 * 这样「改一次标题」不会被下一次自动生成冲掉。
 *
 * 时长优先用 ffprobe 读取；读不到写 0（前端会显示 0:00，不影响播放）。
 */

import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const ROOT = process.cwd();
const VIDEO_DIR = path.join(ROOT, 'video');
const LIST_PATH = path.join(ROOT, 'list.json');
const ASSETS = path.join(ROOT, 'assets');
const EXT = new Set(['.mp4', '.webm', '.m4v', '.mov']);
const IMG = new Set(['.jpg', '.jpeg', '.png', '.webp']);
const FALLBACK_COVERS = ['./assets/cover-1.svg', './assets/cover-2.svg', './assets/cover-3.svg', './assets/cover-4.svg'];

function walk(dir) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    if (ent.name.startsWith('.')) continue;
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) out.push(...walk(full));
    else out.push(full);
  }
  return out;
}

function relPosix(abs) {
  return path.relative(ROOT, abs).split(path.sep).join('/');
}

const HAS_FFPROBE = spawnSync('ffprobe', ['-version'], { encoding: 'utf8' }).status === 0;
if (!HAS_FFPROBE) console.warn('note  本机没有 ffprobe，时长一律写 0（Actions 上会自动读取真实时长）');

function probe(abs) {
  if (!HAS_FFPROBE) return { duration: 0, codec: '', w: 0, h: 0 };
  const r = spawnSync('ffprobe', [
    '-v', 'error',
    '-select_streams', 'v:0',
    '-show_entries', 'stream=codec_name,width,height',
    '-show_entries', 'format=duration',
    '-of', 'json',
    abs
  ], { encoding: 'utf8' });
  let j = {};
  try { j = JSON.parse(String(r.stdout || '{}')); } catch (e) { j = {}; }
  const st = (j.streams && j.streams[0]) || {};
  const dur = parseFloat(j.format && j.format.duration);
  return {
    duration: Number.isFinite(dur) ? Math.round(dur * 100) / 100 : 0,
    codec: st.codec_name || '',
    w: st.width || 0,
    h: st.height || 0
  };
}

function gitTime(rel) {
  const r = spawnSync('git', ['log', '-1', '--format=%ct', '--', rel], { encoding: 'utf8' });
  const t = parseInt(String(r.stdout || '').trim(), 10);
  return Number.isFinite(t) ? t : 0;
}

function slug(s) {
  return String(s)
    .replace(/\.[^.]+$/, '')
    .replace(/[\\/:*?"<>|#%\s]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60) || 'item';
}

function isHashLike(name) {
  return /^[0-9a-f]{24,}$/i.test(name);
}

const old = fs.existsSync(LIST_PATH) ? JSON.parse(fs.readFileSync(LIST_PATH, 'utf8')) : { categories: [] };
const oldByPath = new Map();
for (const c of old.categories || []) {
  for (const v of c.videos || []) oldByPath.set(v.path, v);
}

const files = walk(VIDEO_DIR).filter(f => EXT.has(path.extname(f).toLowerCase())).filter(f => {
  const size = fs.statSync(f).size;
  if (size < 1024) {
    console.warn(`skip  ${relPosix(f)}  (${size} B) — 疑似空文件/占位文件，请在 GitHub 上上传真实视频`);
    return false;
  }
  return true;
});
const usedIds = new Set();
const groups = new Map();

files.forEach((abs, i) => {
  const rel = relPosix(abs);
  const parts = rel.split('/');            // video/<cat?>/<name>
  const catName = parts.length > 2 ? parts[1] : '未分类';
  const base = path.basename(abs, path.extname(abs));
  const prev = oldByPath.get(rel);

  const coverFile = ['.jpg', '.jpeg', '.png', '.webp']
    .map(ext => path.join(path.dirname(abs), base + ext))
    .find(p => fs.existsSync(p));

  const hashLike = isHashLike(base);
  let title = prev && prev.title && !/（在这里改标题）/.test(prev.title) ? prev.title : null;
  if (!title) title = hashLike ? '未命名视频 ' + base.slice(0, 6) : base;

  // id 用文件名派生（不用序号），这样增删视频不会让已有 id 全部漂移、丢收藏与进度
  let id = prev && prev.id ? prev.id : slug(base);
  if (usedIds.has(id)) id = id + '-' + (i + 1);
  usedIds.add(id);

  const meta = probe(abs);
  if (HAS_FFPROBE && meta.codec && !/^(h264|vp8|vp9|av1)$/.test(meta.codec)) {
    console.warn(`warn  ${rel}  codec=${meta.codec} — 部分浏览器（Chrome/安卓）可能播不了，建议导出为 H.264`);
  }
  if (HAS_FFPROBE && !meta.duration) console.warn(`warn  ${rel}  ffprobe 读不到时长，文件可能损坏或不是视频`);

  const entry = {
    id,
    title,
    path: rel,
    cover: prev && prev.cover ? prev.cover : (coverFile ? './' + relPosix(coverFile) : FALLBACK_COVERS[i % FALLBACK_COVERS.length]),
    duration: meta.duration,
    size: fs.statSync(abs).size
  };

  if (!groups.has(catName)) groups.set(catName, []);
  groups.get(catName).push({ entry, ct: gitTime(rel) });
});

const categories = [...groups.entries()]
  .sort((a, b) => (a[0] === '未分类' ? 1 : b[0] === '未分类' ? -1 : a[0].localeCompare(b[0], 'zh')))
  .map(([name, list]) => ({
    key: slug(name),
    name,
    videos: list
      .sort((a, b) => (b.ct - a.ct) || a.entry.path.localeCompare(b.entry.path, 'zh'))
      .map(x => x.entry)
  }));

const out = {
  site: old.site || '笑一笑视频库',
  updated: new Date().toISOString(),
  categories
};

fs.writeFileSync(LIST_PATH, JSON.stringify(out, null, 2) + '\n', 'utf8');
const total = categories.reduce((n, c) => n + c.videos.length, 0);
console.log(`list.json 已生成：${categories.length} 个分类 / ${total} 条视频`);
categories.forEach(c => console.log(`  - ${c.name} (${c.key}): ${c.videos.length}`));

/* ------------------------------------------------------------------ *
 * 音乐库：music/ → music.json
 *   music/<歌手>/<专辑>/<歌名>.mp3
 *   music/<歌手 - 歌名>.mp3
 *   music/cover.jpg | <专辑>.jpg → 专辑/单曲封面
 * ------------------------------------------------------------------ */

const MUSIC_DIR = path.join(ROOT, 'music');
const MUSIC_PATH = path.join(ROOT, 'music.json');
const AUDIO_EXT = new Set(['.mp3', '.m4a', '.aac', '.flac', '.wav', '.ogg', '.opus']);

function splitArtist(base) {
  const m = base.match(/^(.+?)\s*[-－—–]\s*(.+)$/);
  return m ? { artist: m[1].trim(), title: m[2].trim() } : { artist: '', title: base };
}

function pickCover(abs, album) {
  const dir = path.dirname(abs);
  const base = path.basename(abs, path.extname(abs));
  const names = [
    base + '.jpg', base + '.jpeg', base + '.png', base + '.webp',
    'cover.jpg', 'cover.jpeg', 'cover.png', 'cover.webp',
    'folder.jpg', 'folder.png'
  ];
  if (album) names.push(album + '.jpg', album + '.png', album + '.webp');
  for (const n of names) {
    const p = path.join(dir, n);
    if (fs.existsSync(p)) return p;
  }
  return null;
}

if (fs.existsSync(MUSIC_DIR)) {
  const prevMusic = fs.existsSync(MUSIC_PATH) ? JSON.parse(fs.readFileSync(MUSIC_PATH, 'utf8')) : { tracks: [] };
  const prevTrack = new Map((prevMusic.tracks || []).map(t => [t.path, t]));
  const used = new Set();

  const tracks = walk(MUSIC_DIR)
    .filter(f => AUDIO_EXT.has(path.extname(f).toLowerCase()))
    .filter(f => {
      const size = fs.statSync(f).size;
      if (size < 1024) { console.warn(`skip  ${relPosix(f)}  (${size} B) — 空文件`); return false; }
      return true;
    })
    .map((abs, i) => {
      const rel = relPosix(abs);
      const parts = rel.split('/');                       // music/<artist?>/<album?>/<name>
      const seg = parts.slice(1, -1);                      // 去掉 music 与文件名
      const base = path.basename(abs, path.extname(abs));
      // 有歌手目录时：目录即歌手、文件名为歌名（不再按 " - " 拆，避免「曲目-01」被误拆）
      // 只在 music/ 根目录下的 "歌手 - 歌名.mp3" 才拆
      const parsed = seg.length === 0 ? splitArtist(base) : { artist: '', title: base };
      const artist = seg[0] || parsed.artist || '未知歌手';
      const album = seg.length > 1 ? seg[1] : '未分类专辑';
      const title = seg.length === 0 ? parsed.title : base;

      const prev = prevTrack.get(rel);
      let id = prev && prev.id ? prev.id : slug(artist + '-' + title);
      if (used.has(id)) id = id + '-' + (i + 1);
      used.add(id);

      const cover = pickCover(abs, album);
      const meta = probe(abs);
      if (HAS_FFPROBE && !meta.duration) console.warn(`warn  ${rel}  读不到时长，可能不是音频`);

      return {
        id,
        title,
        artist: prev && prev.artist ? prev.artist : artist,
        album: prev && prev.album ? prev.album : album,
        path: rel,
        cover: prev && prev.cover ? prev.cover : (cover ? './' + relPosix(cover) : ''),
        duration: meta.duration,
        size: fs.statSync(abs).size
      };
    })
    .sort((a, b) => (a.artist + a.album + a.title).localeCompare(b.artist + b.album + b.title, 'zh'));

  fs.writeFileSync(MUSIC_PATH, JSON.stringify({
    site: prevMusic.site || '私人音乐云盘',
    updated: new Date().toISOString(),
    tracks
  }, null, 2) + '\n', 'utf8');

  const albums = new Set(tracks.map(t => t.artist + '/' + t.album)).size;
  console.log(`music.json 已生成：${tracks.length} 首 / ${new Set(tracks.map(t => t.artist)).size} 位歌手 / ${albums} 张专辑`);
} else {
  console.log('music/ 目录不存在，跳过 music.json');
}

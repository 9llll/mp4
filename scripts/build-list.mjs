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

function ffprobeDuration(abs) {
  const r = spawnSync('ffprobe', [
    '-v', 'error',
    '-show_entries', 'format=duration',
    '-of', 'default=nw=1:nk=1',
    abs
  ], { encoding: 'utf8' });
  if (r.status !== 0 || !r.stdout) return 0;
  const d = parseFloat(String(r.stdout).trim());
  return Number.isFinite(d) ? Math.round(d * 100) / 100 : 0;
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

const files = walk(VIDEO_DIR).filter(f => EXT.has(path.extname(f).toLowerCase()));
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

  const entry = {
    id,
    title,
    path: rel,
    cover: prev && prev.cover ? prev.cover : (coverFile ? './' + relPosix(coverFile) : FALLBACK_COVERS[i % FALLBACK_COVERS.length]),
    duration: ffprobeDuration(abs),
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

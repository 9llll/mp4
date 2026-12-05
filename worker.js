/**
 * Cloudflare Worker · GitHub raw 视频代理
 *
 * 路由：
 *   GET|HEAD /<任意仓库内路径>  → https://raw.githubusercontent.com/{GH_OWNER}/{GH_REPO}/{GH_BRANCH}/{path}
 *   GET|HEAD /__list            → 仓库根 list.json（短缓存 60s）
 *   GET      /health            → { ok: true }
 *
 * 关键点：
 *   1. 完整透传 Range → 回 206 + Content-Range + Accept-Ranges，否则进度条拖动会废。
 *   2. CORS 暴露 Content-Length / Content-Range / Accept-Ranges，前端才能拿到时长与缓冲。
 *   3. caches.default 按 URL + Range 缓存 GET，仅 200/206 入缓存。
 *   4. REFERER_ALLOW 非空时做防盗链白名单。
 *   5. GH_TOKEN 存在时支持私有仓库。
 */

const RAW_HOST = 'https://raw.githubusercontent.com';

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    // ---------- 预检 ----------
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders(request, env) });
    }

    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return json({ error: 'method_not_allowed' }, 405, request, env);
    }

    // ---------- 防盗链 ----------
    if (!refererAllowed(request, env)) {
      return json({ error: 'forbidden_referer' }, 403, request, env);
    }

    // ---------- 健康检查 ----------
    if (url.pathname === '/health') {
      return json({ ok: true }, 200, request, env, { 'Cache-Control': 'no-store' });
    }

    // ---------- 列表 ----------
    if (url.pathname === '/__list') {
      const upstream = rawUrl(env, 'list.json');
      return proxy(request, env, upstream, { listMode: true });
    }

    // ---------- 视频 / 封面 / 任意静态资源 ----------
    const path = decodeURIComponent(url.pathname.replace(/^\/+/, ''));
    if (!path) return json({ error: 'empty_path' }, 400, request, env);
    if (path.indexOf('..') >= 0) return json({ error: 'bad_path' }, 400, request, env);

    const upstream = rawUrl(env, path);
    return proxy(request, env, upstream, { listMode: false });
  }
};

/* ------------------------------------------------------------------ */

function rawUrl(env, path) {
  const owner = env.GH_OWNER || 'your-github-name';
  const repo = env.GH_REPO || 'your-repo';
  const branch = env.GH_BRANCH || 'main';
  const clean = String(path).replace(/^\/+/, '');
  return `${RAW_HOST}/${owner}/${repo}/${branch}/${clean}`;
}

function corsHeaders(request, env) {
  const allow = env.ALLOW_ORIGIN || '*';
  const origin = request.headers.get('Origin') || '';
  // 单一来源时回显，方便将来加 credentials；'*' 时直接返回通配
  const value = allow === '*' ? '*' : (allow.split(',').map(s => s.trim()).indexOf(origin) >= 0 ? origin : allow.split(',')[0].trim());
  return {
    'Access-Control-Allow-Origin': value,
    'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
    'Access-Control-Allow-Headers': 'Range, If-None-Match, If-Modified-Since',
    'Access-Control-Expose-Headers': 'Content-Length, Content-Range, Accept-Ranges, ETag',
    'Access-Control-Max-Age': '86400',
    'Vary': 'Origin'
  };
}

function refererAllowed(request, env) {
  const allow = (env.REFERER_ALLOW || '').trim();
  if (!allow) return true;
  const list = allow.split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
  if (!list.length) return true;

  const ref = request.headers.get('Referer') || request.headers.get('Origin') || '';
  if (!ref) return false; // 空 Referer 视为盗链（直链/嵌入）

  let host = '';
  try { host = new URL(ref).hostname.toLowerCase(); } catch (e) { return false; }

  return list.some(function (item) {
    const d = item.replace(/^https?:\/\//, '').replace(/\/.*$/, '').toLowerCase();
    return host === d || host.endsWith('.' + d);
  });
}

async function proxy(request, env, upstreamUrl, opts) {
  const listMode = !!(opts && opts.listMode);
  const range = request.headers.get('Range') || '';

  // 边缘缓存键：URL + Range（不同 Range 不能共用）
  // 注意：Range 必须放进 query。URL 片段（# 之后）在 Request 构造时会被丢弃，
  // 用 '#r=' 会让所有 Range 退化成同一个键，拖动进度条会拿到别的字节段。
  const cache = caches.default;
  const cacheKey = new Request(upstreamUrl + (range ? '?__r=' + encodeURIComponent(range) : ''), { method: 'GET' });
  const isGet = request.method === 'GET';

  if (isGet) {
    const hit = await cache.match(cacheKey);
    if (hit) {
      const res = new Response(hit.body, hit);
      applyCors(res, request, env);
      return res;
    }
  }

  const headers = new Headers();
  if (range) headers.set('Range', range);
  const inm = request.headers.get('If-None-Match');
  if (inm) headers.set('If-None-Match', inm);
  const ims = request.headers.get('If-Modified-Since');
  if (ims) headers.set('If-Modified-Since', ims);
  if (env.GH_TOKEN) headers.set('Authorization', `Bearer ${env.GH_TOKEN}`);
  headers.set('User-Agent', 'video-proxy-worker');

  let upstream;
  try {
    upstream = await fetch(upstreamUrl, {
      method: request.method,
      headers,
      redirect: 'follow',
      cf: { cacheEverything: false }
    });
  } catch (e) {
    return json({ error: 'upstream_fetch_failed', detail: String(e && e.message || e) }, 502, request, env);
  }

  if (upstream.status === 404) {
    return json({ error: 'not_found', path: upstreamUrl }, 404, request, env);
  }
  if (upstream.status === 403) {
    return json({ error: 'upstream_forbidden', hint: '私有仓库请配置 GH_TOKEN' }, 403, request, env);
  }
  if (!(upstream.status === 200 || upstream.status === 206)) {
    return json({ error: 'upstream_error', status: upstream.status }, 502, request, env);
  }

  const outHeaders = new Headers();
  // 透传长度 / 区间 / 类型 / 缓存校验
  ['content-type', 'content-length', 'content-range', 'etag', 'last-modified', 'accept-ranges'].forEach(function (k) {
    const v = upstream.headers.get(k);
    if (v) outHeaders.set(k, v);
  });

  outHeaders.set('Accept-Ranges', 'bytes');
  outHeaders.set('Cache-Control', listMode
    ? 'public, max-age=60'
    : 'public, max-age=86400');
  outHeaders.set('Vary', 'Origin');

  const body = request.method === 'HEAD' ? null : upstream.body;
  const res = new Response(body, { status: upstream.status, statusText: upstream.statusText, headers: outHeaders });
  applyCors(res, request, env);

  // 只缓存干净的成功响应（206 也缓存，拖动进度才不会每次都打回 GitHub）
  if (isGet && !listMode) {
    const clone = res.clone();
    // clone 的 headers 已含 CORS，命中缓存后仍可复用
    try { await cache.put(cacheKey, clone); } catch (e) { /* 缓存失败不影响主流程 */ }
  }

  return res;
}

function applyCors(res, request, env) {
  const h = corsHeaders(request, env);
  Object.keys(h).forEach(function (k) {
    try { res.headers.set(k, h[k]); } catch (e) {}
  });
}

function json(obj, status, request, env, extra) {
  const headers = Object.assign({
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  }, extra || {}, corsHeaders(request, env));
  return new Response(JSON.stringify(obj), { status, headers });
}

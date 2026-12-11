'use strict';
// =============================================================================
// ★★[T2058 2026-12-11] 지형 타일 메모 디스크 표(손잡이 `T2058_TILE_MEMO` — ★T2069 켬 기본(미설정 = 켬 · `=0` 끔) · 끔 = 이 파일을 아무도 안 부른다)
//   무엇: zone.js 타일 메모(`terrain-tilecache` · 타일마다 물 · 바위 4비트)를 T2019 거리 표와 같은 폴더(`_t2019Dir` · `T2019_DIST_CACHE=0` 이면 끔)에
//     `tile-<존>-<열쇠>.json.gz` 로 적고, 다음 부팅이 메모를 만들자마자(첫 물음 전) 읽어 깐다 — 거리 표 증서 · 시딩이 첫 셈(물 · 바위 13초 남짓)을 안 한다.
//   ★증명은 열쇠로만(표본 0): 메모 한 칸 = `terrain.isWaterCellLocal / isRockCellLocal(존, 타일 가운데)` — 이 두 함수의 답이 기대는 것을 다 열쇠에 넣는다:
//     ① `terrain.js` 모듈에서 `require` 로 닿는 모든 파일의 내용(지형 JSON · zone-config · 지형 생성 · 선분 색인 · region-profiles … — 두 술어를 한 번씩 불러 늦게 실리는 것도 싣고 잰다)
//     ② 그 파일들이 읽는 env(글자에서 `env.<이름>` 을 찾아 그 이름의 값 · 이름을 지어 읽는 자리는 아래 표에 적힌 머리말만 — 표에 없는 꼴이면 이 길 끔)
//     ③ 메모 꼴(`terrain-tilecache.js` 내용) · 메모에 넣는 함수의 글자(zone.js `_computeWaterCell` · `_computeRockCell` · `_t333Prebake`) · 존 · 존 크기 · 타일 수
//     ④ node 판 · 아키텍처(수학 함수 결과가 판마다 다를 수 있다)
//   세계 DB · 세계 상태(다리 · 환호 · 마을)는 이 두 함수가 안 읽는다(zone.js 의 해안 띠 · 다리 · 환호는 메모 밖에서 따로 본다) — 보고/T2058 표 ①.
//   적는 때: 부팅이 끝난 자리(listen) — 빗나간 판이거나, 읽은 판에서 새로 센 칸이 있으면(같은 열쇠 = 같은 답 → 합친 메모). 적기 전에 열쇠를 다시 재서
//     읽을 때와 다르면(그 뒤 새 모듈이 닫힘에 들었다) 안 적는다. 임시 파일 → 이름 바꾸기 · 존 · 갈래마다 고친 때 순 최근 4 개(`_t2040Prune`) · 꼬리표는 `dist-cache.log`.
// =============================================================================
const fs = require('fs'), path = require('path'), zlib = require('zlib'), crypto = require('crypto');

const VER = 'T2058/1';
//   이름을 지어 env 를 읽는 자리 — 파일 이름 → 그 이름들의 머리말(그 머리말로 시작하는 env 를 다 열쇠에 넣는다)
const DYN_ENV = { 'zone-config.js': ['ZONE_HOST_'] };
const _S = { on: false, key: null, file: null, hit: 0, miss: 0, bad: 0, wrote: 0, skip: 0, why: null, loaded: 0, filled: 0, bytes: 0, keyMs: 0, readMs: 0, writeMs: 0, files: [], env: [], gone: 0 };
let _ctx = null;

function _closure(terrainFile, extra) {   // → 절대 경로 목록(정렬) · node_modules 밖
  const seen = new Set(), st = [require.cache[terrainFile]];
  while (st.length) {
    const m = st.pop();
    if (!m || !m.filename || seen.has(m.filename)) continue;
    seen.add(m.filename);
    for (const c of m.children || []) st.push(c);
  }
  for (const f of extra) seen.add(f);
  return [...seen].filter((f) => !/[\\/]node_modules[\\/]/.test(f)).sort();
}

// → { key, files, env } | { why } (열쇠를 못 세움 = 이 길 끔)
function makeKey(o) {
  const t0 = Date.now();
  const tf = require.resolve('./terrain'), cf = require.resolve('./terrain-tilecache');
  if (!require.cache[tf]) return { why: 'terrain 모듈이 안 실림' };
  //   늦게 실리는 모듈까지 싣는다(두 술어를 한 번씩 — 답은 쓰지 않는다)
  try { o.terrain.isWaterCellLocal(o.zoneId, 16, 16); o.terrain.isRockCellLocal(o.zoneId, 16, 16); } catch (e) { return { why: '술어 부름 실패 ' + e.message }; }
  const files = _closure(tf, [cf]);
  const H = crypto.createHash('sha1'), envNames = new Set(), envPre = new Set();
  H.update([VER, o.zoneId, o.ZONE.zoneWidth + 'x' + o.ZONE.zoneHeight, o.cache.tilesW + 'x' + o.cache.tilesH, process.version, process.arch].join('|') + '\n');
  H.update(o.fnText + '\n');
  for (const f of files) {
    let buf;
    try { buf = fs.readFileSync(f); } catch (e) { return { why: '못 읽음 ' + path.basename(f) }; }
    H.update(path.basename(f) + '|' + buf.length + '|'); H.update(buf); H.update('\n');
    if (!/\.js$/.test(f)) continue;
    const src = buf.toString('utf8');
    for (const m of src.matchAll(/\benv\.([A-Za-z_][A-Za-z0-9_]*)/g)) envNames.add(m[1]);
    if (/\benv\s*\[/.test(src)) {
      const pre = DYN_ENV[path.basename(f)];
      if (!pre) return { why: '이름 지어 읽는 env — ' + path.basename(f) };
      for (const p of pre) envPre.add(p);
    }
  }
  for (const k of Object.keys(process.env)) for (const p of envPre) if (k.startsWith(p)) envNames.add(k);
  const env = [...envNames].sort();
  for (const k of env) H.update(k + '=' + (process.env[k] === undefined ? '\u0000' : process.env[k]) + '\n');
  return { key: H.digest('hex'), files, env, ms: Date.now() - t0 };
}

function _path(dir, zoneId, key) { return path.join(dir, 'tile-' + zoneId + '-' + key.slice(0, 24) + '.json.gz'); }
function _computed(memo) { let n = 0; for (let i = 0; i < memo.length; i++) if (memo[i] & 5) n++; return n; }
function _tag(s, c) { c = c || _ctx; if (c && c.log) c.log(c.dir, s, c.zoneId); }

// o = { dir, zoneId, ZONE, cache, terrain, fnText, log(dir, tag, zone), prune(dir, pre, keep) } → 이 판의 문맥(적을 때 넘김) | null
function load(o) {
  if (!o || !o.dir || !o.cache || !o.cache._memo) return null;
  _S.on = true;
  const K = makeKey(o);
  _ctx = Object.assign({}, o, { key: K.key || null });
  if (!K.key) { _S.why = K.why; _tag(`T2058 tile off — ${K.why}`); return null; }
  _S.key = K.key; _S.keyMs = K.ms; _S.files = K.files.map((f) => path.relative(path.join(__dirname, '..'), f)); _S.env = K.env;
  const f = _path(o.dir, o.zoneId, K.key); _S.file = f;
  const t0 = Date.now(), memo = o.cache._memo;
  try {
    const raw = fs.readFileSync(f);
    const J = JSON.parse(zlib.gunzipSync(raw).toString('utf8'));
    if (J.ver !== VER || J.key !== K.key || J.tilesW !== o.cache.tilesW || J.tilesH !== o.cache.tilesH) throw new Error('머리 다름');
    const b = zlib.inflateSync(Buffer.from(J.memo, 'base64'));
    if (b.length !== memo.length) throw new Error('길이');
    for (let i = 0; i < b.length; i++) { const v = b[i]; if ((v & ~15) || ((v & 2) && !(v & 1)) || ((v & 8) && !(v & 4))) throw new Error('칸 꼴'); }
    for (let i = 0; i < b.length; i++) memo[i] |= b[i];   // 새 메모(빈 판) 위에 — 같은 열쇠 = 같은 답이라 겹친 칸도 같다
    _S.hit++; _S.loaded = J.n | 0; _S.bytes = raw.length; _S.readMs = Date.now() - t0;
    try { const now = new Date(); fs.utimesSync(f, now, now); } catch (e) {}
    if (o.bump) o.bump(o.dir, f);   // ★[T2069] 읽은 파일 = 가장 새것(적은 · 읽은 차례 · `cache-order.json`)
    _ctx.base = _computed(memo);
    _tag(`T2058 tile hit ${K.key.slice(0, 12)} · 칸 ${_S.loaded} · ${(raw.length / 1048576).toFixed(2)}MB · 열쇠 ${K.ms}ms(파일 ${K.files.length} · env ${K.env.length}) · 읽기 ${_S.readMs}ms`);
  } catch (e) {
    if (e.code === 'ENOENT') { _S.miss++; _S.why = '없음'; }
    else { _S.bad++; _S.why = e.message; try { fs.unlinkSync(f); } catch (e2) {} }
    _ctx.base = 0;
    _tag(`T2058 tile miss ${K.key.slice(0, 12)} · ${_S.why} · 열쇠 ${K.ms}ms`);
  }
  return _ctx;
}

// 부팅 끝(listen) — 빗나갔거나 새로 센 칸이 있으면 적는다
function save() {
  const c = _ctx;
  if (!c || !c.key) return false;
  _ctx = null;
  const memo = c.cache._memo, n = _computed(memo);
  _S.filled = n;
  if (n === 0 || (_S.hit && n === c.base)) { _S.skip++; return false; }
  const t0 = Date.now();
  const K = makeKey(c);
  if (K.key !== c.key) { _S.skip++; _S.why = '열쇠 바뀜(' + (K.why || '닫힘 달라짐') + ')'; _tag(`T2058 tile skip — ${_S.why}`, c); return false; }
  const f = _path(c.dir, c.zoneId, c.key);
  try {
    fs.mkdirSync(c.dir, { recursive: true });
    const J = { ver: VER, key: c.key, zone: c.zoneId, tilesW: c.cache.tilesW, tilesH: c.cache.tilesH, n, memo: zlib.deflateSync(Buffer.from(memo.buffer, memo.byteOffset, memo.byteLength)).toString('base64') };
    const z = zlib.gzipSync(Buffer.from(JSON.stringify(J)));
    const tmp = f + '.tmp-' + process.pid + '-' + Math.random().toString(36).slice(2, 8);
    fs.writeFileSync(tmp, z); fs.renameSync(tmp, f);
    _S.wrote++; _S.bytes = z.length; _S.writeMs = Date.now() - t0;
    if (c.prune) _S.gone += c.prune(c.dir, 'tile-' + c.zoneId + '-', f) | 0;
    _tag(`T2058 tile wrote ${c.key.slice(0, 12)} · 칸 ${n} · ${(z.length / 1048576).toFixed(2)}MB · ${_S.writeMs}ms`, c);
    return true;
  } catch (e) { _S.why = '못 적음 ' + e.message; _tag(`T2058 tile ${_S.why}`, c); return false; }
}

module.exports = { VER, DYN_ENV, makeKey, load, save, stat: () => Object.assign({}, _S), _computed };

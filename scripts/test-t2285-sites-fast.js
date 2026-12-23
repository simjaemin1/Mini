#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다
// @bait 1
// === scripts/test-t2285-sites-fast.js — 곁일 현장 훑기(`_t2154Sites`)의 "있나" 질의가 종전 칸 질의와 같은 답 · 같은 판 짓기 차례 (T2285 · 값 무변 · `T2285_SITES_FAST=0` = 종전) ==========
//
// ★왜: 날 경계 뒤 마을 하나의 첫 훑기가 영토 + 나무 고리 5 ~ 7만 칸을 칸마다 `t325TreesAtCell`(사분나무 원 질의 + 색인 배열)로 물어 30 ~ 110 ms 였다(보고/T2285 §1).
// ★이 하네스가 지키는 계약(`server/zone.js` `_t2285SiteProbe` · `server/villages.js` `_t2285Fast` · `_t2154SitesOld`):
//   ㉠ 칸마다 `has(cx, cy)` = 종전 `_actEntitiesAtCell(cx, cy, types).length > 0` — 나무 · 군락 두 종 · 사분나무에 꽂힌 자리(e.x)와 개체 자리(r.x)가 어긋난 개체 ·
//      칸 경계 · 원 24 밖 귀퉁이 · 색인에만 있는 칸 · 둘 다 없는 칸 · 색인이 던지는 칸까지 · 자명 통과 금지(참 · 거짓 · 사분나무 답 · 색인 답이 다 나옴)
//   ㉡ 판 짓기(`_ringTable` 캐시 빗나감) 줄(청크 · 차례 · 횟수)이 종전과 같다 — 사분나무에 그 칸 개체가 있으면 색인을 안 묻는 것까지 · 같은 훑기 안 다시 묻기는 기억한 판(청크마다 한 번)
//   ㉢ 마을 훑기 — 새 길(`_t2285Fast`) ↔ 종전 길(`_t2154SitesOld`)의 현장 목록(차례까지) · 고리 칸 수가 같다(영토 · 고리 · 음수 칸 · 영토 빈 마을)
//   ㉣ `T2285_SITES_FAST=0` 이면 종전 길 · `verify` 면 둘 다 돌려 견줌 · 부르는 자리는 `_t2154Sites` 한 곳
//   ㉤ 미리 짓기(ⓑ · `T2285_RING_PRE`) — 훑기가 지은 판이 목록에 들고 · 다음 날 공용 몫으로 다 짓고 · 그 뒤 훑기는 판 짓기 0 · 답 같음 · `0` 이면 목록 0
//   ㉤b 고리 칸 셈 미리(ⓒ · 같은 손잡이) — 영토 크기 합이 바뀐 뒤 한 바퀴 · 셈을 이미 가진 마을만 · 몫 안에서
//   ㉥ 미끼 — 사분나무 사각(꽂힌 자리) 거름을 빼면(바꾼 자리 1) ㉠ 이 빨강
// 실제 판 견줌: 로컬 꼴 실제 시계 판 `T2285_SITES_FAST=verify` = 보고/T2285 §3.
'use strict';
if (require.main === module) require('./lib-port').noCentral();   // 존 글자를 읽기만 한다(띄우지 않음) — 린트 ⑯d 머리 줄(닿지 않는 central 주소)
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..');
const { Quadtree } = (() => { const m = require(path.join(ROOT, 'server', 'quadtree.js')); return m.Quadtree ? m : { Quadtree: m }; })();
const { cellChunksOf } = require(path.join(ROOT, 'server', 'chunk.js'));
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const ZS = fs.readFileSync(path.join(ROOT, 'server', 'zone.js'), 'utf8'), VS = fs.readFileSync(path.join(ROOT, 'server', 'villages.js'), 'utf8');
const grab = (S, re) => (S.match(re) || [''])[0];
const OLD_ACT = grab(ZS, /\nfunction _actEntitiesAtCell\(cellX, cellY, types, raw\) \{[\s\S]*?\n\}\n/);
const OLD_IDX = grab(ZS, /\nfunction _idxAtCell\(cellX, cellY, raw, day\) \{[\s\S]*?\n\}\n/);
const PROBE = grab(ZS, /\nfunction _t2285SiteProbe\(kind, x0, y0, x1, y1\) \{[\s\S]*?\n\}\n/);
const VFAST = grab(VS, /\nfunction _t2285Fast\(vil, j\) \{[\s\S]*?\n\}\n/), VOLD = grab(VS, /\nfunction _t2154SitesOld\(vil, j, f\) \{[\s\S]*?\n\}\n/);
const BAIT_LINE = 'if (!(e.x >= px - 24 && e.x < px + 24 && e.y >= py - 24 && e.y < py + 24)) continue;';
ok(OLD_ACT && OLD_IDX && PROBE && VFAST && VOLD, '[전제] 다섯 함수 글자를 찾았다', [OLD_ACT, OLD_IDX, PROBE, VFAST, VOLD].map((s) => s.length).join(' · '));

// ── 꾸민 세계 — 160 × 160 칸 · 청크 1,024 px(32칸) · 산 개체(사분나무) + 색인 개체(청크 판) ──
const N = 160, CS = 1024;
let _s = 2285; const rnd = () => ((_s = (_s * 1103515245 + 12345) >>> 0) / 4294967296);
const KINDS = ['tree', 'sapling', 'bush', 'rock', 'berry_bush'];
function makeWorld() {
  const qt = new Quadtree(0, 0, N * 32, N * 32);
  let id = 0;
  for (let i = 0; i < 2600; i++) {   // 산 개체 — 일부는 칸 귀퉁이 · 경계 · 꽂힌 자리 어긋남
    const t = KINDS[(rnd() * KINDS.length) | 0]; let x = rnd() * N * 32, y = rnd() * N * 32;
    const u = rnd(); if (u < 0.15) { x = Math.floor(x / 32) * 32 + (rnd() < 0.5 ? 0 : 31.999); y = Math.floor(y / 32) * 32 + (rnd() < 0.5 ? 0 : 31.999); }   // 귀퉁이(원 24 안 · 22.6)
    const r = { id: 'q' + id++, type: t, x, y };
    const ex = u > 0.9 ? x + (rnd() - 0.5) * 60 : x, ey = u > 0.9 ? y + (rnd() - 0.5) * 60 : y;   // 꽂힌 자리 어긋남(사각은 e · 원은 r)
    qt.insert({ x: ex, y: ey, ref: r });
  }
  const tables = new Map();   // 청크 키 → Map(칸 번호 → 개체 배열)
  for (let i = 0; i < 9000; i++) {
    const t = KINDS[(rnd() * KINDS.length) | 0], x = rnd() * N * 32, y = rnd() * N * 32;
    const qx = Math.floor(x / CS), qy = Math.floor(y / CS), k = qx + '_' + qy, c = Math.floor(x / 32) * 65536 + Math.floor(y / 32);
    let T = tables.get(k); if (!T) tables.set(k, (T = new Map()));
    const a = T.get(c); const e = { type: t, x, y }; if (a) a.push(e); else T.set(c, [e]);
  }
  return { qt, tables };
}
function makeZone(W, src, opt) {   // 종전 · 새 함수를 같은 가짜 존 위에서
  const log = [], warns = [];
  const ctx = {
    qtResources: W.qt, chunkManager: { chunkSize: CS }, cellChunksOf, _cellNum: (x, y) => x * 65536 + y,
    _T325_TYPES: { tree: 1, sapling: 1 }, _t347Types: () => ({ bush: 1, berry_bush: 1 }),
    _t2342GoTypes: (t) => t,   // ★[T2342] 철이 안 가르는 날(받은 표 그대로)
    gameDayNow: () => 7, _idxWarnOnce: (w, e) => warns.push(String(e && e.message)),
    _ringStat: { miss: 0 }, _ringCache: new Map(), _t2285Pre: { keys: new Set(), add: 0 }, T2285_RING_PRE: true, T2285_VERIFY: false,
    _ringTable: (qx, qy, raw, day) => { log.push(qx + '_' + qy + (raw ? 'r' : '') + '@' + day); if (qx === 3 && qy === 4) throw new Error('판 못 지음');
      const k = qx + '_' + qy, h = ctx._ringCache.get(k); if (h && h.day === day) return h.cells;
      ctx._ringStat.miss++; ctx.built.push(k); const cells = W.tables.get(k) || new Map(); ctx._ringCache.set(k, { day, cells }); return cells; },
    built: [],
  };
  Object.assign(ctx, opt || {});
  const names = Object.keys(ctx).filter((k) => k !== 'built');
  const fn = new Function(...names, `${OLD_IDX}\n${OLD_ACT}\n${src}\nreturn { act: _actEntitiesAtCell, probe: _t2285SiteProbe };`);
  return Object.assign(fn(...names.map((k) => ctx[k])), { log, warns, ctx });
}
const W = makeWorld();
const cells = []; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) cells.push([x, y]);
cells.push([-1, 5], [5, -1]);   // 음수 칸(종전도 묻는다)

console.log('\n① 칸마다 같은 답 — 나무 · 군락');
for (const kind of ['tree', 'grove']) {
  const Zo = makeZone(W, PROBE), Zn = makeZone(W, PROBE);
  const types = kind === 'tree' ? Zo.ctx._T325_TYPES : Zo.ctx._t347Types();
  const has = Zn.probe(kind, -1, -1, N - 1, N - 1);
  let same = 0, yes = 0, qtYes = 0, idxYes = 0; const bad = [];
  for (const [cx, cy] of cells) {
    let a = null; try { a = Zo.act(cx, cy, types); } catch (e) { a = null; }
    const o = !!(a && a.length), n = has(cx, cy);
    if (o === n) same++; else if (bad.length < 4) bad.push(`${cx},${cy} 종전 ${o} 새 ${n}`);
    if (o) yes++;
    if (o) { const q = W.qt.queryCircle(cx * 32 + 16, cy * 32 + 16, 24).filter((r) => types[r.type] && Math.floor(r.x / 32) === cx && Math.floor(r.y / 32) === cy); if (q.length) qtYes++; else idxYes++; }
  }
  ok(same === cells.length, `① ${kind} 칸 ${cells.length} 같은 답`, `${same}/${cells.length} ${bad.join(' ; ')}`);
  ok(yes > 50 && yes < cells.length - 50 && qtYes > 20 && idxYes > 20, `① ${kind} 자명 통과 아님 — 있음 ${yes} · 사분나무 답 ${qtYes} · 색인 답 ${idxYes}`);
  console.log('\n② 판 짓기 부름 줄 같음 — ' + kind);
  ok(Zo.ctx.built.length > 10 && Zo.ctx.built.join('|') === Zn.ctx.built.join('|'), `② ${kind} 판 짓기(캐시 빗나감) ${Zo.ctx.built.length} ↔ ${Zn.ctx.built.length} 줄 같음(차례까지)`);
  { const uniq = new Set(Zn.log.filter((x) => !/^3_4/.test(x))).size, fails = Zn.log.filter((x) => /^3_4/.test(x)).length;
    ok(Zn.log.length === uniq + fails && Zo.log.length > Zn.log.length, `② ${kind} 새 길은 청크마다 한 번만 판을 묻는다(던지는 청크는 칸마다 다시) — 부름 ${Zo.log.length} → ${Zn.log.length}`); }
  ok(Zo.warns.length > 0 && Zo.warns.length === Zn.warns.length, `② ${kind} 색인이 던진 칸 — 경고 같은 수(종전 ${Zo.warns.length} · 새 ${Zn.warns.length})`);
}
// 꽂힌 자리 어긋남이 실제로 답을 가르는지(사각은 e · 원은 r) — 이 세계에 그런 개체가 있어야 ① 이 그 갈래를 본다
{ let n = 0; const walk = (q) => { for (const e of q.entities) if (e.x !== e.ref.x) n++; if (q.divided) { walk(q.nw); walk(q.ne); walk(q.sw); walk(q.se); } }; walk(W.qt); ok(n > 100, '① [전제] 꽂힌 자리 ≠ 개체 자리인 산 개체', n); }

// ★[T2342] 철이 한 종(berry_bush)을 가르는 날 — 종전 칸 질의 뒤 같은 거름(산 개체가 있으면 색인을 안 묻는 규칙 그대로)과 같은 답
{ const Zo = makeZone(W, PROBE), Zn = makeZone(W, PROBE, { _t2342GoTypes: () => ({ bush: 1 }) }), types = Zo.ctx._t347Types(), has = Zn.probe('grove', -1, -1, N - 1, N - 1);
  let same = 0, cut = 0;
  for (const [cx, cy] of cells) { const a = Zo.act(cx, cy, types), o = a.some((r) => r.type === 'bush'); if (o === has(cx, cy)) same++; if (a.length && !o) cut++; }
  ok(same === cells.length && cut > 50 && Zo.ctx.built.join('|') === Zn.ctx.built.join('|'), '② 철이 가르는 날 — 거른 칸 질의와 같은 답 · 판 짓기 줄 같음', `${same}/${cells.length} · 철에 걸린 칸 ${cut}`); }

console.log('\n③ 마을 훑기 — 새 길 ↔ 종전 길 목록 같음');
function vilRun(src, vil, j, Z) {
  const SZ = 32;
  const state = { deps: { t325TreesAtCell: (x, y) => Z.act(x, y, Z.ctx._T325_TYPES), t347GrovesAtCell: (x, y) => Z.act(x, y, Z.ctx._t347Types()), t2285SiteProbe: (k, a, b, c, d) => Z.probe(k, a, b, c, d) } };
  const _t398Cells = (v) => ({ xy: v._xy });
  const fn = new Function('state', 'SZ', '_t398Cells', `${VFAST}\n${VOLD}\nreturn { fast: _t2285Fast, old: _t2154SitesOld };`);
  const F = fn(state, SZ, _t398Cells);
  return src === 'fast' ? F.fast(vil, j) : F.old(vil, j, j === 'lumberjack' ? state.deps.t325TreesAtCell : state.deps.t347GrovesAtCell);
}
const vils = [];
for (let v = 0; v < 6; v++) {
  const t = new Set(), cx = 20 + ((rnd() * 120) | 0), cy = 20 + ((rnd() * 120) | 0);
  if (v !== 5) for (let i = 0; i < 300; i++) t.add((cx + ((rnd() * 30) | 0) - 15) + ',' + (cy + ((rnd() * 30) | 0) - 15));
  const xy = []; for (let dy = -25; dy <= 25; dy++) for (let dx = -25; dx <= 25; dx++) if (!t.has((cx + dx) + ',' + (cy + dy))) xy.push(cx + dx - (v === 1 ? 40 : 0), cy + dy);   // 마을 1 은 고리가 음수 칸까지
  vils.push({ name: 'v' + v, _terrSet: v === 5 ? new Set() : t, _xy: xy });
}
let lsame = 0, ltot = 0, lfound = 0, rfound = 0; const lbad = [];
for (const vil of vils) for (const j of ['lumberjack', 'forager']) {
  const Zo = makeZone(W, PROBE), Zn = makeZone(W, PROBE);
  const O = vilRun('old', vil, j, Zo), F = vilRun('fast', vil, j, Zn); ltot++;
  const a = JSON.stringify(O.list), b = JSON.stringify(F.list);
  if (a === b && O.n === F.n && Zo.ctx.built.join('|') === Zn.ctx.built.join('|')) lsame++; else lbad.push(`${vil.name} ${j} ${O.list.length}/${F.list.length} 고리 ${O.n}/${F.n}`);
  lfound += O.list.length; rfound += O.n;
}
ok(lsame === ltot, '③ 마을 6 × 갈래 2 — 목록(차례 · 자리) · 고리 칸 수 · 판 짓기 줄 같음', `${lsame}/${ltot} ${lbad.join(' ; ')}`);
ok(lfound > 500 && rfound > 200, '③ 자명 통과 아님 — 찾은 현장 · 그중 고리 칸', `${lfound} · ${rfound}`);

console.log('\n④ 손잡이 · 부르는 자리');
const SITES = grab(VS, /\nfunction _t2154Sites\(vil, j, day\) \{[\s\S]*?\n\}\n/);
ok(/const T2285_SITES_FAST = \(\(\) => \{ const s = process\.env\.T2285_SITES_FAST; return s === '0' \? 0 : \(s === 'verify' \? 2 : 1\); \}\)\(\);/.test(VS), '④ 손잡이 — `0` 만 끔 · `verify` 견줌 · 그 밖 켬');
ok(/if \(T2285_SITES_FAST && f && state\.deps\.t2285SiteProbe\)/.test(SITES) && /_t2154SitesOld\(vil, j, f\)/.test(SITES), '④ `_t2154Sites` 가 켬일 때만 새 길 · 끔은 종전 글자(`_t2154SitesOld`)');
ok((VS.match(/_t2285Fast\(/g) || []).length === 2 && (ZS.match(/_t2285SiteProbe\(/g) || []).length === 2, '④ 부르는 자리 하나씩(정의 + 한 곳)');
for (const [env, want] of [['0', 'off'], ['verify', 'verify'], ['', 'on']]) {
  const out = execFileSync(process.execPath, ['-e', "process.stdout.write(require('./server/villages').__t2285().mode)"], { cwd: ROOT, env: Object.assign({}, process.env, { T2285_SITES_FAST: env }), encoding: 'utf8' });
  ok(out === want, `④ T2285_SITES_FAST='${env}' → ${want}`, out);
}

console.log('\n⑤ 미리 짓기(ⓑ) — 훑기가 지은 판을 다음 날 공용 몫으로 · 그 뒤 훑기는 판을 안 짓고 답은 같다');
const PRE = grab(ZS, /\nfunction _t2285Prebuild\(\) \{[\s\S]*?\n\}\n/);
ok(PRE.length > 0 && /if \(T2285_RING_PRE\) \{ _t2285Prebuild\(\);/.test(ZS) && /const T2285_RING_PRE = process\.env\.T2285_RING_PRE !== '0';/.test(ZS), '⑤ 미리 짓기 함수 · 틱 부름(손잡이 안) · 손잡이 `0` 만 끔');
{ let day = 7; const Z = makeZone(W, PROBE, { gameDayNow: () => day });
  const run = () => { const h = Z.probe('tree', -1, -1, N - 1, N - 1); return cells.map(([x, y]) => (h(x, y) ? 1 : 0)).join(''); };
  const a1 = run(), b1 = Z.ctx._ringStat.miss, keys = Z.ctx._t2285Pre.keys.size;
  ok(keys > 10 && keys === new Set(Z.ctx.built).size, '⑤ 첫 날 훑기가 지은 판이 목록에 든다', `판 ${b1} · 목록 ${keys}`);
  day = 8;   // 날이 바뀜 — 판은 다시 지어야 한다(날 열쇠)
  const TB = { out: () => false, left: (x) => x }, P = Object.assign(Z.ctx._t2285Pre, { list: null, i: 0, day: null, built: 0, warm: 0, ms: 0, maxMs: 0, ticks: 0, skip: 0, days: 0 });
  const chunkManager = { chunkSize: CS, keyOf: (x, y) => x + '_' + y };
  const pre = new Function('_t2285Pre', 'gameDayNow', 'TB', 'TICK_HZ', 'chunkManager', '_ringCache', '_ringTable', `${PRE}\nreturn _t2285Prebuild;`)(P, () => day, TB, 30, chunkManager, Z.ctx._ringCache, Z.ctx._ringTable);
  let t = 0; while (P.i < (P.list ? P.list.length : 1) && t < 10000) { pre(); t++; }
  const b2 = Z.ctx._ringStat.miss, nb = Z.ctx.built.length; const a2 = run(), b3 = Z.ctx._ringStat.miss;
  if (b3 !== b2) console.log('   날 8 새로 지은 판', Z.ctx.built.slice(nb, nb + 8).join(' '), '· 목록에 있나', Z.ctx.built.slice(nb, nb + 8).map((k) => { const [x, y] = k.split('_').map(Number); return Z.ctx._t2285Pre.keys.has(x * 65536 + y); }).join(','));
  ok(P.built === keys && b2 - b1 === keys, '⑤ 날 8 — 미리 짓기가 목록 판을 다 지었다', `${P.built} · 틱 ${t}`);
  ok(b3 === b2, '⑤ 날 8 훑기 — 판 짓기 0(다 미리 지은 판)', `${b3 - b2}`);
  // 날 8 답은 날 8 에 처음부터 지은 판의 답과 같다(가짜 판은 날과 무관한 세계라 같아야 한다 — 미리 짓기가 판을 바꾸지 않았다)
  const Zc = makeZone(W, PROBE, { gameDayNow: () => 8 }); const hc = Zc.probe('tree', -1, -1, N - 1, N - 1);
  ok(a2 === cells.map(([x, y]) => (hc(x, y) ? 1 : 0)).join('') && a2 === a1, '⑤ 날 8 답 = 처음부터 지은 판의 답');
  const Zf = makeZone(W, PROBE, { T2285_RING_PRE: false }); const hf = Zf.probe('tree', -1, -1, N - 1, N - 1); for (const [x, y] of cells) hf(x, y);
  ok(Zf.ctx._t2285Pre.keys.size === 0 && Zf.ctx._t2285Pre.add > 10, '⑤ `T2285_RING_PRE=0` — 목록에 안 든다(미리 짓기 무동작)', `지은 판 ${Zf.ctx._t2285Pre.add} · 목록 0`); }

console.log('\n⑤b 고리 칸 셈 미리(ⓒ) — 영토 크기가 바뀐 뒤 한 바퀴 · 셈을 가진 마을만');
{ const WARM = grab(VS, /\nfunction t2285Warm\(ms\) \{[\s\S]*?\n\}\n/);
  ok(WARM.length > 0 && /if \(T2285_RING_PRE\) \{ _t2285Prebuild\(\); if \(T2285_RC_WARM && SimVillages\.t2285Warm && !TB\.out\(1000 \/ TICK_HZ \/ 2, 't2285w'\)\)/.test(ZS) && /const T2285_RC_WARM = process\.env\.T2285_RC_WARM === '1';/.test(ZS), '⑤b 함수 · 존 틱 부름(끔 기본 `T2285_RC_WARM=1` 만 · 공용 몫)');
  const calls = []; const mk = (n, c) => ({ name: 'v' + n, _terrSet: new Set(Array.from({ length: 10 + n }, (_, k) => k + ',0')), _t398C: c });
  const state = { villages: [mk(0, { key: 'r10' }), mk(1, null), mk(2, { key: 'sq' }), mk(3, { key: 'r13' })] };
  const f = new Function('state', '_t398Cells', `const _t2285W = { sig: -1, i: 0, pass: 0, n: 0, ms: 0, ticks: 0 };\n${WARM}\nreturn t2285Warm;`)(state, (v) => calls.push(v.name));
  const a = f(50), b = f(50); state.villages[3]._terrSet.add('99,0'); const c = f(50); const d0 = calls.length; state.villages[0]._terrSet.add('98,0'); const z = f(0);
  ok(a === 2 && calls.slice(0, 2).join() === 'v0,v3' && b === 0 && c === 2 && z === 0 && calls.length === d0, '⑤b 첫 바퀴 = 셈 있는 마을(빈 마을 · 네모 꼴 뺌) · 그대로면 0 · 영토가 자라면 다시 한 바퀴 · 몫 0 이면 0', `${a} · ${b} · ${c} · ${z} · ${calls.join(',')}`); }

console.log('\n⑥ 미끼 — 사분나무 사각(꽂힌 자리 e.x · e.y) 거름을 빼면');
const BAIT = PROBE.replace(BAIT_LINE, '');
{ const Zo = makeZone(W, PROBE), Zb = makeZone(W, BAIT); const hb = Zb.probe('tree', -1, -1, N - 1, N - 1); let diff = 0;
  for (const [cx, cy] of cells) { let a = null; try { a = Zo.act(cx, cy, Zo.ctx._T325_TYPES); } catch (e) {} if (!!(a && a.length) !== hb(cx, cy)) diff++; }
  ok(PROBE.split(BAIT_LINE).length === 2 && BAIT !== PROBE && diff > 0, '⑥ 미끼(바꾼 자리 1) — 칸 답이 갈린다 = ① 이 빨강이 될 수 있다', `다른 칸 ${diff}`); }

console.log(`\n결과: ${pass}/${fail}`);
process.exit(fail ? 1 : 0);

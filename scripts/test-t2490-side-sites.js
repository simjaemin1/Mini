#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다
// @bait 4
// === scripts/test-t2490-side-sites.js — 다시 뜬 뒤 마을을 처음 훑는 곁일 현장이 한 틱을 0.2 ~ 1초 붙들지 않는다 (T2490 · 값 무변 · `T2490_SITE=0` = 종전) ===
// ★지키는 것
//   ① 고리 칸 — 새 셈(`side-sites.ringCells`)이 종전 셈(`villages._t398CellsR` 아래쪽 글자)과 같은 칸 · 같은 차례(이웃 겹침 · 구멍 · 음수 칸 · 폭 셋)
//   ② 칸 물음 — 새 문(`_t2490Probe`)이 종전 문(`_t2285SiteProbe`)과 칸마다 같은 답 · 같은 판 짓기 차례(나무 · 군락 · 산 개체 어긋남 · 철이 가르는 날)
//   ③ 미리 짓기 — 첫 훑기 앞에는 0 · 그 뒤 한 틱에 판 하나까지 · 다 지으면 아직 안 훑은 마을의 첫 훑기가 판을 하나도 안 짓고 답이 같다 · 저장에 실리는 마을 칸을 안 적는다
//   ④ 손잡이 — 켬 기본 · `0` 만 끔 · 부르는 자리
//   ⑤ 미끼 넷
'use strict';
if (require.main === module) require('./lib-port').noCentral();
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process'), ROOT = path.resolve(__dirname, '..');
const { Quadtree } = (() => { const m = require(path.join(ROOT, 'server', 'quadtree.js')); return m.Quadtree ? m : { Quadtree: m }; })(), { cellChunksOf } = require(path.join(ROOT, 'server', 'chunk.js'));
let pass = 0, fail = 0; const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const rd = (f) => fs.readFileSync(path.join(ROOT, 'server', f), 'utf8'), ZS = rd('zone.js'), VS = rd('villages.js'), grab = (S, n) => (S.match(new RegExp('\\nfunction ' + n + '\\([\\s\\S]*?\\n\\}\\n')) || [''])[0];
const SF = path.join(ROOT, 'server', 'side-sites.js'), SS = fs.existsSync(SF) ? require(SF) : null, SRC = SS ? fs.readFileSync(SF, 'utf8') : '';
const OLD = grab(ZS, '_t2285SiteProbe'), NEW = grab(ZS, '_t2490Probe'), WARM = grab(ZS, '_t2490Warm'), RING = grab(VS, '_t398CellsR'), BOX = grab(VS, '_t398Box'), CH = grab(VS, 't2490Chunks');
ok(SS && OLD && NEW && WARM && RING && BOX && CH, '[전제] 새 · 종전 함수 글자를 찾았다', [OLD, NEW, WARM, RING, BOX, CH].map((s) => s.length).join(' · '));
if (!SS || !NEW || !WARM || !CH) { console.log(`\n결과: ${pass}/${fail}`); process.exit(1); }
const load = (src) => { const m = { exports: {} }; new Function('module', 'require', 'process', src)(m, require, { env: {} }); return m.exports; };
const LINE = "  if (SideSites.ON) return (vil._t398C = { key, ring: 1, xy: SideSites.ringCells(own, b, nb, R) });";
let _s = 2490; const rnd = () => { _s = (_s + 0x6d2b79f5) | 0; let t = Math.imul(_s ^ (_s >>> 15), 1 | _s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }, ri = (n) => (rnd() * n) | 0;

console.log('\n① 고리 칸 — 종전 셈과 같은 칸 · 같은 차례');
const mkV = (id, cx, cy, n, w) => { const t = new Set(); for (let i = 0; i < n; i++) t.add((cx + ri(w) - (w >> 1)) + ',' + (cy + ri(w) - (w >> 1))); return { dbId: id, name: 'v' + id, ccx: cx, ccy: cy, _terrSet: t }; };
const ringOf = (S, on) => new Function('state', 'SideSites', 'T2216_RING_FAR', 'T325_R', `${BOX}\n${RING}\nreturn _t398CellsR;`)({ villages: [] }, Object.assign({}, S, { ON: on }), 80, 16);
const worlds = []; for (let i = 0; i < 5; i++) worlds.push([mkV(1, 60 + ri(40), 60 + ri(40), 500, 30), mkV(2, 110 + ri(40), 70 + ri(40), 400, 26), mkV(3, 20 + ri(20), 120 + ri(30), 300, 24), mkV(4, 12, 12, 150, 20)]);
const cmpRing = (S) => { const O = ringOf(S, false), N = ringOf(S, true); let same = 0, tot = 0, n = 0, cut = 0; for (const V of worlds) for (const R of [3, 16, 40]) for (const v of V) { v._t398C = null; const a = O(v, V, R); v._t398C = null; const b = N(v, V, R); v._t398C = null; const c = O(v, [v], R); v._t398C = null; tot++; n += a.xy.length / 2; if (c.xy.length > a.xy.length) cut++; if (a.key === b.key && a.ring === b.ring && a.xy.length === b.xy.length && a.xy.every((x, i) => x === b.xy[i])) same++; } return { same, tot, n, cut }; };
{ const r = cmpRing(SS); ok(VS.split(LINE).length === 2 && r.same === r.tot && r.n > 20000 && r.cut > 10, '① 마을 20 × 폭 셋 — 같음(이웃 땅이 실제로 빠진 판이 있다)', `${r.same}/${r.tot} · 칸 ${r.n} · 이웃이 깎은 판 ${r.cut}`); }

// ── 꾸민 세계(칸 160 × 160 · 청크 32칸)
const N = 160, CS = 1024, KINDS = ['tree', 'sapling', 'bush', 'rock', 'berry_bush'];
const W = (() => { const qt = new Quadtree(0, 0, N * 32, N * 32), tables = new Map();
  for (let i = 0; i < 2600; i++) { let x = rnd() * N * 32, y = rnd() * N * 32; const u = rnd(); if (u < 0.15) { x = Math.floor(x / 32) * 32 + (rnd() < 0.5 ? 0 : 31.999); y = Math.floor(y / 32) * 32 + (rnd() < 0.5 ? 0 : 31.999); } qt.insert({ x: u > 0.9 ? x + (rnd() - 0.5) * 60 : x, y: u > 0.9 ? y + (rnd() - 0.5) * 60 : y, ref: { type: KINDS[ri(5)], x, y } }); }
  for (let i = 0; i < 9000; i++) { const x = rnd() * N * 32, y = rnd() * N * 32, gx = Math.max(0, Math.floor((x - rnd() * 90) / CS)), k = gx + '_' + Math.floor(y / CS), c = Math.floor(x / 32) * 65536 + Math.floor(y / 32); let T = tables.get(k); if (!T) tables.set(k, (T = new Map())); const a = T.get(c), e = { type: KINDS[ri(5)], x, y }; if (a) a.push(e); else T.set(c, [e]); }   // 청크 밖으로 넘친 개체까지
  return { qt, tables }; })();
function zone(src, name, opt) { const built = []; let day = 7;
  const ctx = Object.assign({ qtResources: W.qt, chunkManager: { chunkSize: CS, keyOf: (x, y) => x + '_' + y }, cellChunksOf, _cellNum: (x, y) => x * 65536 + y, _T325_TYPES: { tree: 1, sapling: 1 }, _t347Types: () => ({ bush: 1, berry_bush: 1 }), _t2342GoTypes: (t) => t,
    gameDayNow: () => day, _idxWarnOnce: () => {}, _ringStat: { miss: 0 }, _ringCache: new Map(), _t2285Pre: { keys: new Set(), add: 0 }, T2285_RING_PRE: true, T2285_VERIFY: false, SideSites: SS, TICK_MS: 1000 / 30, T2490_TICK: 0.5, _t2477Ms: (h) => h, SimVillages: {},
    _ringTable: (x, y, raw, d) => { const k = x + '_' + y, h = ctx._ringCache.get(k); if (h && h.day === d) return h.cells; ctx._ringStat.miss++; built.push(k); const cells = W.tables.get(k) || new Map(); ctx._ringCache.set(k, { day: d, cells }); return cells; } }, opt || {});
  const nm = Object.keys(ctx); return { f: new Function(...nm, `${src}\nreturn ${name};`)(...nm.map((k) => ctx[k])), ctx, built, setDay: (d) => { day = d; } }; }
const cells = []; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) cells.push([x, y]);
const cmpProbe = (src, kind, opt) => { const O = zone(OLD, '_t2285SiteProbe', opt), Z = zone(src, '_t2490Probe', opt), a = O.f(kind, 0, 0, N - 1, N - 1), b = Z.f(kind, 0, 0, N - 1, N - 1); let same = 0, yes = 0; for (const [x, y] of cells) { const p = a(x, y), q = b(x, y); if (p === q) same++; if (p) yes++; } return { same, yes, n: cells.length, order: O.built.join('|') === Z.built.join('|'), built: Z.built.length, keys: Z.ctx._t2285Pre.keys.size }; };
console.log('\n② 칸 물음 — 종전 문과 같은 답 · 같은 판 짓기 차례');
for (const [kind, opt, nm] of [['tree', null, '나무'], ['grove', null, '군락'], ['grove', { _t2342GoTypes: () => ({ bush: 1 }) }, '군락(철이 가르는 날)']]) { const r = cmpProbe(NEW, kind, opt); ok(r.same === r.n && r.order && r.built > 10 && r.keys === r.built && r.yes > 500 && r.yes < r.n - 500, `② ${nm}`, `${r.same}/${r.n} · 있음 ${r.yes} · 판 ${r.built}`); }

console.log('\n③ 미리 짓기');
function warmRun(src, S) { const V = [mkV(1, 45, 45, 200, 20), mkV(2, 100, 60, 200, 20), { dbId: 3, name: 'v3', _terrSet: new Set() }, mkV(4, 80, 120, 200, 20)]; let asked = false;
  const chunks = new Function('state', 'SideSites', 'T2216_RING_FAR', 'T325_R', `${CH}\nreturn t2490Chunks;`)({ villages: V }, S, 20, 16), before = V.map((v) => Object.keys(v).join());
  const Z = zone(`const _t2490W = { b: 0, v: 0, xy: null, q: null, i: 0, done: !SideSites.ON, built: 0, had: 0 };\n${src}\n${NEW}\nconst R = { warm: _t2490Warm, probe: _t2490Probe, W: _t2490W };`, 'R', { SideSites: S, SimVillages: { t2490Asked: () => asked, t2490Chunks: chunks } });
  let most = 0; for (let i = 0; i < 50; i++) Z.f.warm(5); const idle = Z.built.length; asked = true; for (let i = 0; i < 50; i++) Z.f.warm(20); const busy = Z.built.length + Z.f.W.b;
  let t = 0; while (!Z.f.W.done && t < 3000) { const n = Z.built.length; Z.f.warm(5); most = Math.max(most, Z.built.length - n); t++; }
  const n0 = Z.built.length; let miss = 0, bad = 0, asks = 0;
  const RO = ringOf(SS, false);
  for (const v of V) { if (!v._terrSet.size) continue; const xy = RO(v, V, 20).xy.slice(); for (const k of v._terrSet) xy.push(...k.split(',').map(Number)); let X0 = 1e9, X1 = -1e9, Y0 = 1e9, Y1 = -1e9; for (let i = 0; i < xy.length; i += 2) { X0 = Math.min(X0, xy[i]); X1 = Math.max(X1, xy[i]); Y0 = Math.min(Y0, xy[i + 1]); Y1 = Math.max(Y1, xy[i + 1]); }
    const has = Z.f.probe('tree', X0, Y0, X1, Y1), O = zone(OLD, '_t2285SiteProbe').f('tree', X0, Y0, X1, Y1); for (let i = 0; i < xy.length; i += 2) { if (xy[i] < 0 || xy[i + 1] < 0) continue; asks++; if (has(xy[i], xy[i + 1]) !== O(xy[i], xy[i + 1])) bad++; } }
  miss = Z.built.length - n0; const wrote = V.some((v, i) => { const k = Object.keys(v).filter((x) => x !== '_t398C' && x !== '_t398Box').join(); return k !== before[i]; });
  return { idle, busy, most, n0, miss, bad, asks, wrote, uniq: new Set(Z.built).size, keys: Z.ctx._t2285Pre.keys.size, done: Z.f.W.done, chunks, V }; }
const r3 = warmRun(WARM, Object.assign({}, SS, { ON: true }));
ok(r3.idle === 0, '③ 첫 훑기 앞 50틱 — 판 0(몸 없는 판은 하나도 안 짓는다)', r3.idle);
ok(r3.busy === 0, '③ 본문이 간격의 절반을 넘긴 틱(20 ms) — 셈 0', r3.busy);
ok(r3.done && r3.most === 1 && r3.n0 > 10 && r3.n0 === r3.uniq, '③ 그 뒤 한 틱에 판 하나까지 · 같은 판을 두 번 안 짓는다', `판 ${r3.n0} · 한 틱 최대 ${r3.most}`);
ok(r3.miss === 0 && r3.bad === 0 && r3.asks > 5000, '③ 미리 지은 뒤 마을마다 첫 훑기 — 판 짓기 0 · 답은 새로 지은 판의 답', `새 판 ${r3.miss} · 다른 답 ${r3.bad}/${r3.asks}`);
ok(r3.keys >= r3.n0, '③ 지은 판은 이튿날 미리 짓기 목록에 든다', `${r3.keys}`);
{ const v = mkV(9, 50, 50, 100, 14), f = new Function('state', 'SideSites', 'T2216_RING_FAR', 'T325_R', `${CH}\nreturn t2490Chunks;`)({ villages: [v] }, SS, 20, 16), k0 = Object.keys(v).join(), S = { b: 0, v: 0, xy: null }, steps = []; for (let r; (r = f(S, CS, cellChunksOf)); ) steps.push(r.length); ok(steps.length === 3 && steps[0] === 0 && steps[1] === 0 && steps[2] > 4 && Object.keys(v).join() === k0, '③ 목록을 내는 셈은 마을 칸을 하나도 안 적는다(저장에 실리는 고리 · 상자 칸) · 상자 · 고리 · 목록을 세 틱에 나눔', steps.join()); }

console.log('\n④ 손잡이 · 부르는 자리');
for (const [v, w] of [['', 'true'], ['0', 'false'], ['1', 'true']]) { const e = Object.assign({}, process.env); delete e.T2490_SITE; if (v) e.T2490_SITE = v; const o = execFileSync(process.execPath, ['-e', "process.stdout.write(String(require('./server/side-sites').ON))"], { cwd: ROOT, env: e, encoding: 'utf8' }); ok(o === w, `④ T2490_SITE='${v}' → ${w}`, o); }
ok(/\n  _t2490Warm\(_tickHr0\);[^\n]*\n  _t2477Idle\(_tickHr0\);/.test(ZS) && /SideSites\.ON && !T2285_VERIFY \? _t2490Probe\(kind, x0, y0, x1, y1\) : _t2285SiteProbe\(/.test(ZS), '④ 틱 끝이 미리 짓기를 부른다 · 견줌 판(verify)은 종전 문');

console.log('\n⑤ 미끼');
const swap = (s, a, b) => [s.split(a).length === 2, s.replace(a, () => b)];
{ const [one, s] = swap(SRC, 'g[y * W + x] = 2;', ';'), r = cmpRing(load(s)); ok(one && r.same < r.tot, '⑤ 미끼 ㉠ 이웃 땅을 안 뺀 고리(바꾼 자리 1) → ① 빨강', `${r.same}/${r.tot}`); }
{ const [one, s] = swap(NEW, "if (l) return l === 2;", 'if (l) return true;'), r = cmpProbe(s, 'grove', { _t2342GoTypes: () => ({ bush: 1 }) }); ok(one && r.same < r.n, '⑤ 미끼 ㉡ 철에 못 따는 산 개체를 딸 것으로(바꾼 자리 1) → ② 빨강', `${r.same}/${r.n}`); }
{ const [one, s] = swap(WARM, 'S.built++; return;', 'S.built++;'), r = warmRun(s, Object.assign({}, SS, { ON: true })); ok(one && r.most > 1, '⑤ 미끼 ㉢ 한 틱에 다 짓기(바꾼 자리 1) → ③ 빨강', `한 틱 최대 ${r.most}`); }
{ const [one, s] = swap(SRC, 'for (const qx of X[C[i] - x0]) {', 'for (const qx of X[C[i] - x0].slice(0, 1)) {'), r = warmRun(WARM, Object.assign({}, load(s), { ON: true })); ok(one && r.miss > 0, '⑤ 미끼 ㉣ 넘친 이웃 청크를 뺀 목록(바꾼 자리 1) → ③ 빨강', `첫 훑기가 지은 판 ${r.miss}`); }

console.log(`\n결과: ${pass}/${fail}`); process.exit(fail ? 1 : 0);

#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다
// @bait 4
// === scripts/test-t2490-side-sites.js — 다시 뜬 뒤 마을을 처음 훑는 곁일 현장이 한 틱을 0.2 ~ 1초 붙들지 않는다 (T2490 · 값 무변 · `T2490_SITE=0` = 종전) ===
// ★지키는 것
//   ① 고리 칸 — 새 셈(`side-sites.ringCells`)이 종전 셈(`villages._t398CellsR` 아래쪽 글자)과 같은 칸 · 같은 차례(이웃 겹침 · 구멍 · 음수 칸 · 폭 셋)
//   ② 칸 물음 — 새 문(`_t2490Probe`)이 종전 문(`_t2285SiteProbe`)과 칸마다 같은 답 · 같은 판 짓기 차례(나무 · 군락 · 산 개체 어긋남 · 철이 가르는 날)
//   ③ 나무 곁일 문 — 모자람 문을 숲 훑기 앞에 물어도 종전 차례와 물음마다 답 · 하루 모자람 · 훑은 목록이 같다(하루 안에 곳간과 숲이 움직여도) · 닫힌 날은 훑기 0 · 고리 칸을 세는 때도 같다
//   ④ 손잡이 — 켬 기본 · `0` 만 끔 · 부르는 자리
//   ⑤ 미끼 넷
'use strict';
if (require.main === module) require('./lib-port').noCentral();
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process'), ROOT = path.resolve(__dirname, '..');
const { Quadtree } = (() => { const m = require(path.join(ROOT, 'server', 'quadtree.js')); return m.Quadtree ? m : { Quadtree: m }; })(), { cellChunksOf } = require(path.join(ROOT, 'server', 'chunk.js'));
let pass = 0, fail = 0; const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const rd = (f) => fs.readFileSync(path.join(ROOT, 'server', f), 'utf8'), ZS = rd('zone.js'), VS = rd('villages.js'), grab = (S, n) => (S.match(new RegExp('\\nfunction ' + n + '\\([\\s\\S]*?\\n\\}\\n')) || [''])[0];
const SF = path.join(ROOT, 'server', 'side-sites.js'), SS = fs.existsSync(SF) ? require(SF) : null, SRC = SS ? fs.readFileSync(SF, 'utf8') : '';
const OLD = grab(ZS, '_t2285SiteProbe'), NEW = grab(ZS, '_t2490Probe'), RING = grab(VS, '_t398CellsR'), BOX = grab(VS, '_t398Box'), HAS = grab(VS, '_t2490WoodHas');
ok(SS && OLD && NEW && RING && BOX && HAS, '[전제] 새 · 종전 함수 글자를 찾았다', [OLD, NEW, RING, BOX, HAS].map((s) => s.length).join(' · '));
if (!SS || !NEW || !HAS) { console.log(`\n결과: ${pass}/${fail}`); process.exit(1); }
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
    gameDayNow: () => day, _idxWarnOnce: () => {}, _ringStat: { miss: 0 }, _ringCache: new Map(), _t2285Pre: { keys: new Set(), add: 0 }, T2285_RING_PRE: true, T2285_VERIFY: false, SideSites: SS,
    _ringTable: (x, y, raw, d) => { const k = x + '_' + y, h = ctx._ringCache.get(k); if (h && h.day === d) return h.cells; ctx._ringStat.miss++; built.push(k); const cells = W.tables.get(k) || new Map(); ctx._ringCache.set(k, { day: d, cells }); return cells; } }, opt || {});
  const nm = Object.keys(ctx); return { f: new Function(...nm, `${src}\nreturn ${name};`)(...nm.map((k) => ctx[k])), ctx, built, setDay: (d) => { day = d; } }; }
const cells = []; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) cells.push([x, y]);
const cmpProbe = (src, kind, opt) => { const O = zone(OLD, '_t2285SiteProbe', opt), Z = zone(src, '_t2490Probe', opt), a = O.f(kind, 0, 0, N - 1, N - 1), b = Z.f(kind, 0, 0, N - 1, N - 1); let same = 0, yes = 0; for (const [x, y] of cells) { const p = a(x, y), q = b(x, y); if (p === q) same++; if (p) yes++; } return { same, yes, n: cells.length, order: O.built.join('|') === Z.built.join('|'), built: Z.built.length, keys: Z.ctx._t2285Pre.keys.size }; };
console.log('\n② 칸 물음 — 종전 문과 같은 답 · 같은 판 짓기 차례');
for (const [kind, opt, nm] of [['tree', null, '나무'], ['grove', null, '군락'], ['grove', { _t2342GoTypes: () => ({ bush: 1 }) }, '군락(철이 가르는 날)']]) { const r = cmpProbe(NEW, kind, opt); ok(r.same === r.n && r.order && r.built > 10 && r.keys === r.built && r.yes > 500 && r.yes < r.n - 500, `② ${nm}`, `${r.same}/${r.n} · 있음 ${r.yes} · 판 ${r.built}`); }

console.log('\n③ 나무 곁일 문 — 숲 훑기 앞에');
const OPEN = (VS.match(/\nfunction _t2154WoodBudget\([\s\S]*?\n\}\nfunction _t2154WoodOpen\([^\n]*\n/) || [''])[0];
// 마을 셋 · 여드레 · 하루 물음 서른 번 — 물음 사이에 곳간 나무 · 숲 · 벤 몫이 제멋대로 움직인다. 두 쪽에 같은 씨를 준다
function woodRun(src, on, seed) { _s = seed; const M = new WeakMap(), log = [], St = { scan: 0, ring: [] }, V = [0, 1, 2].map((i) => ({ i, econ: { _t2154Want: 0, _t2154Oth: 0, storage: { wood: 0 } }, trees: 3 })); let day = 0;
  const sites = (v, j, d) => { let C = M.get(v); if (!C) { C = {}; M.set(v, C); } const c = C[j]; if (c && c.day === d) return c.list; St.scan++; St.ring.push(v.i + ':' + d + ':' + log.length); C[j] = { day: d, list: Array.from({ length: v.trees }, (_, k) => k + v.trees * 10) }; return C[j].list; };
  const has = new Function('_t2154M', 'SideSites', '_t2154Sites', 'state', '_t398Cells', `let _t2490Skip = 0;\n${OPEN}\n${src}\nreturn _t2490WoodHas;`)(M, { ON: on }, sites, { deps: { t325TreesAtCell: () => [] } }, (v) => { St.ring.push(v.i + ':' + day + ':' + log.length); });
  for (day = 1; day <= 8; day++) { for (const v of V) { v.econ._t2154Want = ri(3) ? 0 : 5 + ri(20); v.econ.storage.wood = ri(12); }
    for (let q = 0; q < 90; q++) { const v = V[ri(3)], move = ri(6), n = ri(9); if (move === 0) v.econ.storage.wood = n; else if (move === 1) v.trees = ri(3) ? n : 0; const a = has(v, day), C = M.get(v), L = C.lumberjack && C.lumberjack.day === day ? C.lumberjack.list : null;
      log.push(`${v.i} ${a ? 1 : 0} ${a ? L.join() : ''} ${a ? C.wb.def - C.wb.got : ''}`); if (a && move === 2) C.wb.got += 1 + n; } }
  return { log, scan: St.scan, ring: St.ring.join(' '), yes: log.filter((l) => l[2] === '1').length }; }
const cmpWood = (src) => { let same = 0, n = 0, so = 0, sn = 0, ring = 0, yes = 0; for (let k = 1; k <= 20; k++) { const O = woodRun(HAS, false, k * 977), N = woodRun(src, true, k * 977); O.log.forEach((l, i) => { n++; if (l === N.log[i]) same++; }); so += O.scan; sn += N.scan; yes += O.yes; if (O.ring === N.ring) ring++; } return { same, n, so, sn, ring, yes }; };
{ const r = cmpWood(HAS); ok(OPEN && r.same === r.n && r.yes > 1000 && r.yes < r.n - 1000, '③ 물음마다 답 · 훑은 목록 · 남은 모자람이 종전 차례와 같다', `${r.same}/${r.n} · 참 ${r.yes}`);
  ok(r.sn < r.so * 0.7 && r.sn > 20, '③ 숲을 훑은 마을-날이 준다(닫힌 날은 안 훑는다)', `${r.so} → ${r.sn}`); ok(r.ring === 20, '③ 고리 칸을 세는 때가 종전과 같다(그날 첫 물음)', `${r.ring}/20`); }

console.log('\n④ 손잡이 · 부르는 자리');
for (const [v, w] of [['', 'true'], ['0', 'false'], ['1', 'true']]) { const e = Object.assign({}, process.env); delete e.T2490_SITE; if (v) e.T2490_SITE = v; const o = execFileSync(process.execPath, ['-e', "process.stdout.write(String(require('./server/side-sites').ON))"], { cwd: ROOT, env: e, encoding: 'utf8' }); ok(o === w, `④ T2490_SITE='${v}' → ${w}`, o); }
ok(/SideSites\.ON && !T2285_VERIFY \? _t2490Probe\(kind, x0, y0, x1, y1\) : _t2285SiteProbe\(/.test(ZS), '④ 견줌 판(verify)은 종전 문');
ok(VS.split("=== 'lumberjack' ? _t2490WoodHas(").length === 3 && !/_t2154Sites\([^)]*\)\.length > 0 && \(\w+ !== 'lumberjack'/.test(VS), '④ 결정 문과 읽기만 문 둘 다 새 문으로 묻는다');

console.log('\n⑤ 미끼');
const swap = (s, a, b) => [s.split(a).length === 2, s.replace(a, () => b)];
{ const [one, s] = swap(SRC, 'g[y * W + x] = 2;', ';'), r = cmpRing(load(s)); ok(one && r.same < r.tot, '⑤ 미끼 ㉠ 이웃 땅을 안 뺀 고리(바꾼 자리 1) → ① 빨강', `${r.same}/${r.tot}`); }
{ const [one, s] = swap(NEW, "if (l) return l === 2;", 'if (l) return true;'), r = cmpProbe(s, 'grove', { _t2342GoTypes: () => ({ bush: 1 }) }); ok(one && r.same < r.n, '⑤ 미끼 ㉡ 철에 못 따는 산 개체를 딸 것으로(바꾼 자리 1) → ② 빨강', `${r.same}/${r.n}`); }
{ const [one, s] = swap(HAS, '(c && c.day === day) || ', ''), r = cmpWood(s); ok(one && r.ring < 20, '⑤ 미끼 ㉢ 그날 이미 훑은 마을도 다시 닫힌 길로(바꾼 자리 1) → ③ 빨강', `고리 세는 때 같음 ${r.ring}/20`); }
{ const [one, s] = swap(HAS, '_t2154WoodOpen(vil, day)) return', '(_t2154WoodOpen(vil, day), false)) return'), r = cmpWood(s); ok(one && r.same < r.n, '⑤ 미끼 ㉣ 모자란 날에도 안 훑는 문(바꾼 자리 1) → ③ 빨강', `${r.same}/${r.n}`); }

console.log(`\n결과: ${pass}/${fail}`); process.exit(fail ? 1 : 0);

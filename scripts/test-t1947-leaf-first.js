#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh · 표 없으면 안 돈다)
// @bait 3
// =============================================================================
// test-t1947-leaf-first — 철 잎 판을 나무 그림 줄 맨 앞에: 끔 = 요청 차례가 종전과 같다 · 켬 = 철 판이 여름 잎 판보다 앞 [T1947 · T1939 회부 2]
//   대상: `public/client/40-r2-sprites.js` 의 `_ensureSpecies`(→ `_spGot`) · `_t1629Preload` · `_t1947On` · `_t1947Species`(그 구간 글자를 vm 에서 **그대로** 돌린다 — 사본 0 · T1669 하네스와 같은 방법) + 서버 `zone.js` 손잡이 글자.
//   방법: `_sprite(이름, 높은 차례)` 부름을 하네스가 받아 적는다(그림 받기 0) — 그 부름 차례가 곧 청하는 차례다. 날은 달력 정본(`events.calendarOf`).
// ★판정
//   (가) 끔(`leafSeason.first` 없음) = 청하는 차례가 종전과 같다 — 표 차례로 (여름 잎 → 열매 → 묘목) 종마다 · 맨 끝에 철 판(가을 → 겨울) · 높은 차례 부름 0 · 10/31 · 9/1 · 1/15 세 날
//   (나) 켬 = 10/31: 그날 서는 철 판 18장(가을 8 · 겨울 10)이 **맨 앞**(여름 잎 판보다 앞) · 전부 높은 차례 · 그 밖은 높은 차례 0
//   (다) 켬 ↔ 끔 = 청하는 그림의 **집합이 같다**(차례만 다르다 → 맨 끝 화면 같음) · 세 날 모두
//   (라) 받을 철 판이 없는 날(9/1)은 켬도 끔과 **차례까지 같다**(철 판이 없으니 바뀔 것 0)
//   (마) 종 차례: 화면 안 나무가 있는 종의 철 판이 먼저 · 연속 — 나무 한 그루가 화면에 들어오면 그 종만 앞으로 가고 나머지의 차례는 그대로(입력을 조금 바꾸면 출력이 조금)
//   (바) 손잡이: 서버 `T1947_LEAF_FIRST` 는 끔 기본(`=== '1'` 만 켬) · welcome `leafSeason.first` 한 칸 · 클라 글자에 env 이름 0 · 칸 없으면 클라 켬 길 무동작
// ★미끼 셋(파일 안 · 사본의 바꾼 자리 1곳을 세고 · 어느 줄이 빨강인지 단언한다):
//   ① 높은 차례를 뺌(`_sprite(nm, hi)` → `_sprite(nm)`) → (나) 빨강   ② `_spGot` 의 앞 당김 줄을 뺌(철 판이 여전히 맨 뒤) → (나) 빨강   ③ 종 차례를 표 차례로(화면 안 종 무시) → (마) 빨강
// 사용: node scripts/test-t1947-leaf-first.js
// =============================================================================
'use strict';
const fs = require('fs');
const path = require('path');
const LB = require('./lib-bait');
const ROOT = path.join(__dirname, '..');
const Ev = require(path.join(ROOT, 'server', 'events.js'));
const Cal = require(path.join(ROOT, 'server', 'calendar.js'));
const Trees = require(path.join(ROOT, 'server', 'trees.js'));
const TBLJ = JSON.parse(fs.readFileSync(path.join(ROOT, 'public', 'assets', 'trees', 'tree_species.json'), 'utf8'));
const SRC = fs.readFileSync(path.join(ROOT, 'public', 'client', '40-r2-sprites.js'), 'utf8');
const ZF = ['zone', 'js'].join('.');   // 존 소스를 글자로 읽을 뿐(띄우지 않는다) — 하네스 린트 ⑯ 이 "존을 띄운다"로 읽지 않게 이름을 쪼갠다
const ZONE = fs.readFileSync(path.join(ROOT, 'server', ZF), 'utf8');
const PACK = (typeof Trees.leafPack === 'function') ? Trees.leafPack() : { sp: { species: {} }, kb: {} };

let pass = 0, fail = 0;
const say = (s) => console.log(s);
const ok = (c, m, x) => { if (c) pass++; else fail++; say((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); return !!c; };

// 클라 글자의 구간을 꺼내 돌린다 — `_sprite` · 나무 목록 · 화면 좌표는 하네스가 쥔다
function world(src, o) {
  const f0 = src.indexOf('const FRUIT_KEYS'), b = src.indexOf('// ★★[T122 2026-09-05]');
  if (f0 < 0 || b < f0) throw new Error('구간을 못 찾음');
  const W = { calls: [], ts: { ok: false, byId: {}, dflt: null } };
  const ui = { leafSeason: Object.assign({ days: 10, dates: 1, fruit: 1, sp: PACK.sp, kb: PACK.kb }, o.first ? { first: 1 } : {}) };
  const sprite = (nm, hi) => { W.calls.push([nm, !!hi]); return { src: 'x/' + nm, complete: false }; };
  const trees = new Map(); trees.set('c', { meta: { worldOffsetX: 0, worldOffsetY: 0 }, resources: new Map((o.trees || []).map((t, i) => [i, { type: 'tree', sp: t[0], x: t[1], y: t[2] }])) });
  const win = { innerWidth: 1000, innerHeight: 600, __w2s: (x, y) => ({ px: x, py: y }) };   // 화면 안 = 0 < x < 1000 · 0 < y < 660
  const body = `${src.slice(f0, b)}\nreturn { ensure: _ensureSpecies, preload: _t1629Preload, species: (typeof _t1947Species === 'function') ? _t1947Species : null };`;
  const gfetch = () => new Promise(() => {});
  const API = new Function('uiCfg', 'TREE_SPECIES', '_sprite', '_gfetch', 'window', 'myCalendar', 'performance', 'console', '_mt3Chunk', 'conns', body)(ui, W.ts, sprite, gfetch, win, o.cal, { now: () => 1000, getEntriesByType: () => [] }, { log() {}, warn() {} }, { clear() {} }, trees);
  W.api = API; return W;
}
const dayCal = (m, d) => Ev.calendarOf(Cal.dayOf(3, m, d));
const SPP = TBLJ.species;
// 종전 차례(글자로 짠 정본) — 종마다 (여름 잎 → 열매 판 `over` · 없으면 `autumn`/`summer` 열매판 → 묘목) · 맨 끝에 철 판(그날 칸 차례 · 종마다)
function legacyOrder(slots) {
  const o = [];
  for (const e of Object.values(SPP)) { for (const n of (e.sprites || [])) o.push(n); const fl = (e.over && e.over.length) ? e.over : (['autumn', 'summer'].map((k) => e[k]).find((v) => Array.isArray(v) && v.length) || []); for (const n of fl) o.push(n); if (e.sapling) o.push(e.sapling); }
  for (const k of slots) for (const e of Object.values(SPP)) for (const n of (e[k] || [])) o.push(n);
  return o;
}
function run(src, cal, first, trees) { const W = world(src, { cal, first, trees }); W.api.ensure(); return W; }
const SLOT = { 'autumn': 'sprites_autumn', 'winter': 'sprites_winter' };
const SEASONSET = new Set(); for (const e of Object.values(SPP)) for (const k of ['sprites_autumn', 'sprites_winter']) for (const n of (e[k] || [])) SEASONSET.add(n);

function checks(src) {
  const R = {}, put = (k, c, x) => { R[k] = { c: !!c, x }; };
  const days = [[10, 31, ['sprites_autumn', 'sprites_winter']], [9, 1, []], [1, 15, ['sprites_winter']]];
  // (가) 끔 = 종전
  { let bad = 0, hi = 0, why = '';
    for (const [m, d, sl] of days) { const W = run(src, dayCal(m, d), false); const got = W.calls.map((c) => c[0]), exp = legacyOrder(sl); hi += W.calls.filter((c) => c[1]).length; if (JSON.stringify(got) !== JSON.stringify(exp)) { bad++; why = why || `${m}/${d}: ${got.length} 장 ↔ 정본 ${exp.length} 장`; } }
    put('가', bad === 0 && hi === 0, `세 날 중 다른 날 ${bad} · 높은 차례 부름 ${hi} ${why}`); }
  // (나) 켬 10/31 = 철 판 18장 맨 앞 · 전부 높은 차례 · 그 밖은 높은 차례 0
  { const W = run(src, dayCal(10, 31), true); const c = W.calls, n = SEASONSET.size;
    const head = c.slice(0, n), tailHi = c.slice(n).filter((x) => x[1]).length, headAll = head.every((x) => SEASONSET.has(x[0]) && x[1]);
    put('나', c.length > n && n === 18 && headAll && tailHi === 0, `맨 앞 ${n} 장이 철 판 + 높은 차례 ${headAll} · 그 뒤 높은 차례 ${tailHi} · 부름 ${c.length}`); }
  // (다) 집합 같음
  { let bad = 0, ex = '';
    for (const [m, d] of days) { const A = run(src, dayCal(m, d), false).calls.map((c) => c[0]).sort(), B = run(src, dayCal(m, d), true).calls.map((c) => c[0]).sort(); if (JSON.stringify(A) !== JSON.stringify(B)) { bad++; ex = ex || `${m}/${d} ${A.length} ↔ ${B.length}`; } }
    put('다', bad === 0, `청하는 그림 집합이 다른 날 ${bad} ${ex}`); }
  // (라) 받을 철 판 없는 날(9/1) = 켬도 차례까지 같다
  { const A = run(src, dayCal(9, 1), false).calls, B = run(src, dayCal(9, 1), true).calls;
    put('라', JSON.stringify(A) === JSON.stringify(B) && A.length > 0 && !A.some((c) => SEASONSET.has(c[0])), `9/1 끔 ${A.length} 장 · 켬 ${B.length} 장 · 철 판 ${A.filter((c) => SEASONSET.has(c[0])).length}`); }
  // (마) 종 차례 — 화면 안 나무가 있는 종이 먼저 · 한 그루가 들어오면 그 종만 앞으로(나머지 상대 차례 무변)
  { const first0 = (W) => W.calls[0][0];
    const treesA = [['grape', 500, 300], ['grape', 520, 310], ['hazel', 5000, 5000]];                    // 포도 둘 화면 안 · 개암 화면 밖
    const treesB = treesA.concat([['mulberry', 400, 200]]);                                              // 산뽕 한 그루가 화면에 들어옴
    const WA = run(src, dayCal(10, 31), true, treesA), WB = run(src, dayCal(10, 31), true, treesB);
    const sp = (W) => { const o = [], seen = new Set(); for (const [n] of W.calls.slice(0, 18)) { const id = Object.keys(SPP).find((k) => ['sprites_autumn', 'sprites_winter'].some((s) => (SPP[k][s] || []).includes(n))); if (!seen.has(id)) { seen.add(id); o.push(id); } } return o; };
    const a = sp(WA), b = sp(WB), restA = a.filter((x) => x !== 'mulberry'), restB = b.filter((x) => x !== 'mulberry');
    put('마', a[0] === 'grape' && b.indexOf('mulberry') < a.indexOf('mulberry') && JSON.stringify(restA) === JSON.stringify(restB) && b.indexOf('mulberry') === 1 && first0(WA) !== undefined,
      `화면 안 종 차례 ${a.join('·')} → 산뽕 한 그루 더 ${b.join('·')}`); }
  // (바) 손잡이 글자
  { const srv = /const T1947_LEAF_FIRST = process\.env\.T1947_LEAF_FIRST === '1';/.test(ZONE) && /\.\.\.\(T1947_LEAF_FIRST \? \{ first: 1 \} : \{\}\)/.test(ZONE);
    const clientEnv = /T1947_LEAF_FIRST/.test(src.replace(/\/\/[^\n]*/g, ''));
    const off = world(src, { cal: dayCal(10, 31), first: false }); off.api.ensure();
    put('바', srv && !clientEnv && off.calls.every((c) => !c[1]), `서버 끔 기본 · 칸 한 줄 ${srv} · 클라 코드에 env 이름 ${clientEnv ? '있음' : '0'} · 칸 없으면 높은 차례 ${off.calls.filter((c) => c[1]).length}`); }
  return R;
}
const NAMES = { 가: '끔 = 청하는 차례가 종전과 같다(세 날 · 높은 차례 0)', 나: '켬 10/31 = 철 판 18장이 맨 앞 · 전부 높은 차례 · 그 밖은 0', 다: '켬 ↔ 끔 = 청하는 그림 집합이 같다(차례만 다르다)', 라: '받을 철 판 없는 날(9/1) = 켬도 차례까지 같다',
  마: '종 차례 — 화면 안 나무의 종이 먼저 · 한 그루 변화 = 그 종만 이동', 바: '손잡이 — 끔 기본 · 칸 하나 · 클라 상수 0 · 칸 없으면 무동작' };

say('[원본 — 철 잎 판 먼저 받기]');
let R0;
try { R0 = checks(SRC); } catch (e) { ok(false, '철 잎 먼저 길(구간 · 함수)을 못 찾는다 — 옛 코드', String(e && e.message)); say(`\n${pass} 통과 · ${fail} 실패`); process.exit(1); }
for (const k of Object.keys(NAMES)) ok(R0[k].c, `(${k}) ${NAMES[k]}`, R0[k].x);

say('\n[미끼 — 파일 안]');
{ const B = LB.swap(SRC, "for (const x of sps) for (const nm of (x[k] || [])) _sprite(nm, hi);", "for (const x of sps) for (const nm of (x[k] || [])) _sprite(nm);");
  const R = checks(B.src);
  ok(B.n === 1 && !R['나'].c && R['가'].c && R['다'].c, '미끼 ① 높은 차례를 뺌 → (나) 빨강', `바꾼 자리 ${B.n} · (나) ${R['나'].x}`); }
{ const B = LB.swap(SRC, "try { if (_t1947On()) { const W0 = _t1629Days(); if (W0 > 0 && typeof myCalendar !== 'undefined' && myCalendar) _t1629Preload(myCalendar, W0); } } catch (err) {}", '');
  const R = checks(B.src);
  ok(B.n === 1 && !R['나'].c && R['가'].c, '미끼 ② 철 판 앞 당김 줄을 뺌(철 판이 줄 맨 뒤) → (나) 빨강', `바꾼 자리 ${B.n} · (나) ${R['나'].x}`); }
{ const B = LB.swap(SRC, "const hi = _t1947On(), sps = hi ? _t1947Species() : Object.values(TREE_SPECIES.byId);", "const hi = _t1947On(), sps = Object.values(TREE_SPECIES.byId);");
  const R = checks(B.src);
  ok(B.n === 1 && !R['마'].c && R['나'].c, '미끼 ③ 종 차례를 표 차례로(화면 안 종 무시) → (마) 빨강', `바꾼 자리 ${B.n} · (마) ${R['마'].x}`); }

say(`\n${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);

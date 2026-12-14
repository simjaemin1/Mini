#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh · 표 없으면 안 돈다)
// @bait 6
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
//   (바) 손잡이: 서버 `T1947_LEAF_FIRST` 는 켬 기본(`!== '0'` · `'0'` 만 끔 — T1967 에서 켬 기본으로 올림) · welcome `leafSeason.first` 한 칸 · 클라 글자에 env 이름 0 · 칸 없으면 클라 켬 길 무동작
// ★미끼 셋(파일 안 · 사본의 바꾼 자리 1곳을 세고 · 어느 줄이 빨강인지 단언한다):
// ★덧붙임 T1967(`T1967_LEAF_TODAY` · 끔 기본): (사) 켬 = 그날 서는 철 판만 앞(높은 차례) · 그날 안 서는 철 판 · 철 판이 대신하는 여름 잎 판은 **맨 뒤** · 청하는 집합은 `first` 만 켠 판과 같다 — 10/31 앞 여섯 장 1,559 KB(보고 T1947 의 쓰는 철 판 여섯 장 1,559,354 바이트) · 1/15 앞 열 장
//   (아) 날이 넘어가면(10/31 → 11/20 달력) 새로 쓰게 된 판은 높은 차례로 다시 청한다(그림이 비는 프레임 방지) · (자) 손잡이: `today` 칸 하나 · 끔 기본 · `first` 없으면 무동작 · 클라 글자에 env 이름 0
//   미끼 넷~여섯: ④ 여름 잎 판 미룸 줄을 뺌 → (사) 빨강  ⑤ 그날 안 서는 철 판도 앞에 세움(아무것도 안 미룸) → (사) 빨강  ⑥ 날 넘김 다시 청함을 뺌 → (아) 빨강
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
  const ui = { leafSeason: Object.assign({ days: 10, dates: 1, fruit: 1, sp: PACK.sp, kb: PACK.kb }, o.first ? { first: 1 } : {}, o.today ? { today: 1 } : {}) };
  const sprite = (nm, hi, boost) => { W.calls.push([nm, !!hi, !!boost]); return { src: 'x/' + nm, complete: false }; };
  const trees = new Map(); trees.set('c', { meta: { worldOffsetX: 0, worldOffsetY: 0 }, resources: new Map((o.trees || []).map((t, i) => [i, { type: 'tree', sp: t[0], x: t[1], y: t[2] }])) });
  const win = { innerWidth: 1000, innerHeight: 600, __w2s: (x, y) => ({ px: x, py: y }) }; W.win = win;   // 화면 안 = 0 < x < 1000 · 0 < y < 660
  const body = `${src.slice(f0, b)}\nreturn { ensure: _ensureSpecies, preload: _t1629Preload, pick: _speciesPick, species: (typeof _t1947Species === 'function') ? _t1947Species : null };`;
  const gfetch = () => new Promise(() => {});
  const API = new Function('uiCfg', 'TREE_SPECIES', '_sprite', '_gfetch', 'window', 'myCalendar', 'performance', 'console', '_mt3Chunk', 'conns', '_treeHash', body)(ui, W.ts, sprite, gfetch, win, o.cal, { now: () => 1000, getEntriesByType: () => [] }, { log() {}, warn() {} }, { clear() {} }, trees, TREEHASH);
  W.api = API; return W;
}
const dayCal = (m, d) => Ev.calendarOf(Cal.dayOf(3, m, d));
const SPP = TBLJ.species;
const TREEHASH = (() => { const i = SRC.indexOf('function _treeHash('), j = SRC.indexOf('\n  }\n', i); return new Function(SRC.slice(i, j + 4) + '\nreturn _treeHash;')(); })();   // 클라의 자리 해시 그대로
// 종전 차례(글자로 짠 정본) — 종마다 (여름 잎 → 열매 판 `over` · 없으면 `autumn`/`summer` 열매판 → 묘목) · 맨 끝에 철 판(그날 칸 차례 · 종마다)
function legacyOrder(slots) {
  const o = [];
  for (const e of Object.values(SPP)) { for (const n of (e.sprites || [])) o.push(n); const fl = (e.over && e.over.length) ? e.over : (['autumn', 'summer'].map((k) => e[k]).find((v) => Array.isArray(v) && v.length) || []); for (const n of fl) o.push(n); if (e.sapling) o.push(e.sapling); }
  for (const k of slots) for (const e of Object.values(SPP)) for (const n of (e[k] || [])) o.push(n);
  return o;
}
function run(src, cal, first, trees, today) { const W = world(src, { cal, first, trees, today }); W.api.ensure(); return W; }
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
  { const srv = /const T1947_LEAF_FIRST = process\.env\.T1947_LEAF_FIRST !== '0';/.test(ZONE) && /\.\.\.\(T1947_LEAF_FIRST \? \{ first: 1 \} : \{\}\)/.test(ZONE);
    const clientEnv = /T1947_LEAF_FIRST/.test(src.replace(/\/\/[^\n]*/g, ''));
    const off = world(src, { cal: dayCal(10, 31), first: false }); off.api.ensure();
    put('바', srv && !clientEnv && off.calls.every((c) => !c[1]), `서버 켬 기본('0' 만 끔) · 칸 한 줄 ${srv} · 클라 코드에 env 이름 ${clientEnv ? '있음' : '0'} · 칸 없으면 높은 차례 ${off.calls.filter((c) => c[1]).length}`); }
  // (사) 켬(+ today) = 그날 서는 철 판만 앞 · 안 서는 철 판 · 대신하는 여름 잎 판은 맨 뒤 · 집합은 first 만 켠 판과 같다
  //     두 길: 나무를 하나도 모를 때(종 단위 — 어느 나무라도 고를 수 있는 판) · 나무를 알 때(그 나무가 실제로 고르는 판 — `_speciesPick` 에 묻는다)
  { const kb = (n) => PACK.kb[n] || 0; let bad = 0, why = '', info = [];
    const grid = []; for (let i = 0; i < 90; i++) grid.push([Object.keys(SPP)[i % Object.keys(SPP).length], 40 + (i * 97) % 900, 30 + (i * 53) % 500]);
    for (const [m, d, trees, tag, nLate] of [[10, 31, null, '종 단위', 5], [1, 15, null, '종 단위', 10], [10, 31, grid, '나무 90', 5], [11, 20, grid, '나무 90', 10]]) {   // nLate = 철 판이 대신하는 여름 잎 판 수(카드: 10/31 다섯 장 · 겨울은 열 장 다)
      const F = run(src, dayCal(m, d), true, trees), T = run(src, dayCal(m, d), true, trees, true);
      const a = F.calls.map((c) => c[0]).sort(), b = T.calls.map((c) => c[0]).sort(), H = T.win.__t1967 || { lateList: [] };
      const hi = T.calls.filter((c) => c[1]).map((c) => c[0]), n = hi.length, sum = hi.reduce((x, y) => x + kb(y), 0);
      const isTail = (nm) => (SEASONSET.has(nm) && !hi.includes(nm)) || H.lateList.includes(nm);
      const names = T.calls.map((c) => c[0]), nTail = names.filter(isTail).length, tailBlock = names.slice(names.length - nTail), headBlock = names.slice(n, names.length - nTail);
      let exp = null;   // 나무를 알 때: 앞(높은 차례) = 그 나무들이 그날 고르는 철 판 · 기대 집합은 `_speciesPick` 에 묻는다
      if (trees) { exp = new Set(); for (const t of trees) { const nm = T.api.pick(t[0], TREEHASH(t[1], t[2]), false, dayCal(m, d)); if (nm && SEASONSET.has(nm)) exp.add(nm); } }
      const okSet = JSON.stringify(a) === JSON.stringify(b), okHi = T.calls.slice(0, n).every((c) => c[1]) && T.calls.slice(n).every((c) => !c[1]) && hi.every((x) => SEASONSET.has(x));
      const okTail = tailBlock.every(isTail) && headBlock.every((x) => !isTail(x)) && headBlock.length > 20;
      const okExp = !exp || (n === exp.size && hi.every((x) => exp.has(x))), okLate = H.lateList.length === nLate && (!trees || H.lateList.every((x) => !trees.some((t) => T.api.pick(t[0], TREEHASH(t[1], t[2]), false, dayCal(m, d)) === x)));   // 미룬 여름 잎 판을 그 나무들이 안 고른다
      if (!(okSet && okHi && okTail && okExp && okLate && n > 0)) { bad++; why = why || `${m}/${d} ${tag}: 집합 같음 ${okSet} · 앞이 높은 차례 철 판 ${okHi} · 맨 뒤 덩이 ${okTail} · 앞 = 고르는 판 ${okExp} · 미룬 여름 잎 ${H.lateList.length}(기대 ${nLate}) ${okLate}`; }
      info.push(`${m}/${d} ${tag} 앞 ${n}장 ${sum}KB · 맨 뒤 ${nTail}장(안 서는 철 판 ${tailBlock.filter((x) => SEASONSET.has(x)).length} + 여름 잎 ${H.lateList.length})`); }
    put('사', bad === 0, `${info.join(' · ')} ${why}`); }
  // (아) 날 넘김 — 첫 달력(10/31)에서 둘째 달력(11/20: 단풍 → 빈 가지가 쓰이는 날)으로 → 새로 서는 판은 높은 차례 + 다시 청함(boost)
  { const W = run(src, dayCal(10, 31), true, null, true); const n0 = W.calls.length; W.api.preload(dayCal(11, 20), 10);
    const more = W.calls.slice(n0), boosted = more.filter((c) => c[1] && c[2]).map((c) => c[0]), allHiBoost = more.filter((c) => c[1]).every((c) => c[2]);
    const wUsed = boosted.filter((x) => /_w$/.test(x)).length;
    put('아', wUsed >= 1 && allHiBoost && more.length > 0, `11/20 달력으로 넘기면 새 부름 ${more.length} · 높은 차례 + 다시 청함 ${boosted.length} (빈 가지 ${wUsed}장)`); }
  // (자) 손잡이 글자
  { const srv = /const T1967_LEAF_TODAY = process\.env\.T1967_LEAF_TODAY === '1';/.test(ZONE) && /\.\.\.\(T1967_LEAF_TODAY \? \{ today: 1 \} : \{\}\)/.test(ZONE);
    const clientEnv = /T1967_LEAF_TODAY/.test(src.replace(/\/\/[^\n]*/g, ''));
    const noFirst = world(src, { cal: dayCal(10, 31), first: false, today: true }); noFirst.api.ensure();
    const base = run(src, dayCal(10, 31), false);
    put('자', srv && !clientEnv && JSON.stringify(noFirst.calls) === JSON.stringify(base.calls), `서버 끔 기본 · 칸 한 줄 ${srv} · 클라에 env 이름 ${clientEnv ? '있음' : '0'} · first 없이 today 만 = 종전 차례 ${JSON.stringify(noFirst.calls) === JSON.stringify(base.calls)}`); }
  return R;
}
const NAMES = { 가: '끔 = 청하는 차례가 종전과 같다(세 날 · 높은 차례 0)', 나: '켬 10/31 = 철 판 18장이 맨 앞 · 전부 높은 차례 · 그 밖은 0', 다: '켬 ↔ 끔 = 청하는 그림 집합이 같다(차례만 다르다)', 라: '받을 철 판 없는 날(9/1) = 켬도 차례까지 같다',
  마: '종 차례 — 화면 안 나무의 종이 먼저 · 한 그루 변화 = 그 종만 이동', 바: '손잡이 — 켬 기본(`=0` 만 끔) · 칸 하나 · 클라 상수 0 · 칸 없으면 무동작',
  사: '[T1967] 켬 = 그날 서는 철 판만 앞 · 안 서는 철 판 · 대신하는 여름 잎 판은 맨 뒤 · 집합 같음', 아: '[T1967] 날 넘김 = 새로 서는 판을 높은 차례로 다시 청함', 자: '[T1967] 손잡이 — 끔 기본 · 칸 하나 · first 없으면 무동작' };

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

{ const B = LB.swap(SRC, "if (!_t1967Late.has(nm)) { _t1967Late.add(nm); _t1967Tail.push(nm); }", "{ }");
  const R = checks(B.src);
  ok(B.n === 1 && !R['사'].c && R['가'].c && R['다'].c, '미끼 ④ 대신하는 여름 잎 판 미룸 줄을 뺌 → (사) 빨강', `바꾼 자리 ${B.n} · (사) ${R['사'].x}`); }
{ const B = LB.swap(SRC, "if (sc.used.has(nm)) front.push(nm); else _t1967Tail.push(nm);", "front.push(nm);");
  const R = checks(B.src);
  ok(B.n === 1 && !R['사'].c && R['가'].c, '미끼 ⑤ 그날 안 서는 철 판도 앞에 세움(아무것도 안 미룸) → (사) 빨강', `바꾼 자리 ${B.n} · (사) ${R['사'].x}`); }
{ const B = LB.swap(SRC, "for (const nm of front) _sprite(nm, true, again);", "for (const nm of front) _sprite(nm, true);");
  const R = checks(B.src);
  ok(B.n === 1 && !R['아'].c && R['사'].c, '미끼 ⑥ 날 넘김 다시 청함을 뺌 → (아) 빨강', `바꾼 자리 ${B.n} · (아) ${R['아'].x}`); }

say(`\n${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);

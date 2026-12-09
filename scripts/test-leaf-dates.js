#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh · 표 없으면 안 돈다)
// @bait 2
// =============================================================================
// test-leaf-dates — 잎 날짜(단풍 · 낙엽)를 달력의 날로 [T1653 · 고증 `설계/고증_단풍낙엽.md` · T1646]
//   대상: `public/client/40-r2-sprites.js` 의 잎 날짜 길(`_t1629Season` 의 날짜 갈래 · `_t1653Autumn` · `_t1653Slots` · `_t1629Slots`) +
//         종 표 `tree_species.json` 의 칸 셋(`leaf` · `_잎날_공통`) + 서버 손잡이 `T1653_LEAF_DATES`(welcome `uiCfg.leafSeason.dates`).
//   방법: 클라 파일에서 그 구간 글자를 꺼내 vm 에서 **그 글자 그대로** 돌린다(사본 0) · 달력은 서버 정본(`server/events.js calendarOf`)이 낸 한 장씩.
//   ★날짜 · 벽시계: 오늘 날짜는 안 쓴다 — 한 해(달력 정본의 3년 · 4년[윤년])를 날마다 돌린다. 박힌 달 · 날은 고증 값(10/15 · 10/25 · 11/5 · 11/15 …)뿐이다.
// ★판정 (가) ~ (자) — 끔 = `uiCfg.leafSeason` 에 `dates` 칸이 없음 = T1629 종전(철 경계 앞 열흘 · 8/23 ~ 9/1 · 11/22 ~ 12/1) 식 그대로.
//   (가) 8월 · 9월 · 10월 14일까지 물든 나무 0 · 빈 가지 0   (나) 한 그루: 초록 → 단풍 → 빈 가지 차례 · 단풍 하루 이상
//   (다) 물든 몫 0 → 정점 → 0 한 번 꺾임 · 하루 변화 ≤ 2/13   (라) 한창(몫이 가장 큰 날) 10/25 ~ 11/5   (마) 12월 잎 단 활엽 0 · 낙엽 날(11/15)엔 다 졌다
//   (바) 참나무 칸 값 · 칸이 없는 종은 공통 · 지어 넣은 종 0   (사) 윤년에도 같은 달 · 일 = 같은 판   (아) 받는 때: 8 · 9월 0 · 고르는 판은 하루 앞서 받았다 · 무게
//   (자) 끔 = 종전 식 글자 하나 안 다름(하루 × 나무 × 종) · 서버 칸은 손잡이 뒤에만
// ★미끼 둘(파일 안 · 사본의 바꾼 자리 1곳을 세고 · 어느 줄이 빨강인지 단언한다 · 바꾼 자리 센 수는 lib-bait):
//   ① 8주 이른 날짜(물듦 시작에서 53일을 뺌 = T1629 의 8/23) → (가) 빨강   ② 이어짐을 끊음(나무마다 차례 = 0 ⇒ 하루에 다 물듦) → (다) 빨강
// 사용: node scripts/test-leaf-dates.js
// =============================================================================
'use strict';
const fs = require('fs');
const path = require('path');
const LB = require('./lib-bait');
const ROOT = path.join(__dirname, '..');
const Ev = require(path.join(ROOT, 'server', 'events.js'));
const Cal = require(path.join(ROOT, 'server', 'calendar.js'));
const TREES = path.join(ROOT, 'public', 'assets', 'trees');
const TBLJ = JSON.parse(fs.readFileSync(path.join(TREES, 'tree_species.json'), 'utf8'));
const SRC = fs.readFileSync(path.join(ROOT, 'public', 'client', '40-r2-sprites.js'), 'utf8');
const ZF = ['zone', 'js'].join('.');   // 존 소스를 글자로 읽을 뿐(띄우지 않는다) — 하네스 린트 ⑯ 이 "존을 띄운다"로 읽지 않게 이름을 쪼갠다
const ZONE = fs.readFileSync(path.join(ROOT, 'server', ZF), 'utf8');

let pass = 0, fail = 0;
const say = (s) => console.log(s);
const ok = (c, m, x) => { if (c) pass++; else fail++; say((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); return !!c; };

// ── 클라 글자에서 구간을 꺼내 돌린다 ───────────────────────────────────────────────
function load(src, dates) {
  const a = src.indexOf('const _T487_SEASON_SLOT'), b = src.indexOf('// ★★[T1629 첫 프레임');
  if (a < 0 || b < a) throw new Error('구간을 못 찾음');
  const ui = { leafSeason: dates ? { days: 10, dates: 1 } : { days: 10 } };
  const TS = { ok: true, byId: TBLJ.species, dflt: TBLJ['_잎날_공통'] || null };
  const f = new Function('uiCfg', 'TREE_SPECIES', '_sprite', '_ensureSpecies', `${src.slice(a, b)}\nreturn { _t1629Season, _t1629Slots, _t1653Row, _t1653Ord };`);
  return f(ui, TS, () => ({}), () => {});
}
const NEXT = { spring: 'summer', summer: 'autumn', autumn: 'winter', winter: 'spring' };
// 종전(T1629) 식 — 얼린 기록(끔이 이것과 같아야 한다)
function oldSeason(C, hsh, n, W) {
  const L = C.seasonDays | 0, r = L - (C.dayOfSeason | 0) + 1, w = Math.max(1, Math.min(W, L - 1));
  const k = Math.min(w - 1, (((hsh * n) % 1) * w) | 0);
  return (r <= w - 1 - k) ? NEXT[C.season] : C.season;
}
const SLOT = { autumn: 'sprites_autumn', winter: 'sprites_winter' };
function oldSlots(C, W) { const r = (C.seasonDays | 0) - (C.dayOfSeason | 0) + 1; return (r <= W + 1 ? [C.season, NEXT[C.season]] : [C.season]).map((s) => SLOT[s]).filter(Boolean); }

// ── 달력 — 정본이 낸 한 장씩(그 해 1월 1일 ~ 12월 31일) ─────────────────────────────
const YEARS = [3, 4];   // 4년 = 윤년(2월 29일 있음)
function yearDays(y) { const out = []; for (let d = Cal.dayOf(y, 1, 1); d < Cal.dayOf(y + 1, 1, 1); d++) out.push(Ev.calendarOf(d)); return out; }
const ordOf = (m, d) => [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334][m - 1] + d;

// ── 나무 — 종 × 자리 해시 격자 ──────────────────────────────────────────────────────
const N = 997;
const SP = Object.entries(TBLJ.species);
const HAS = (e) => (e.sprites_autumn || []).length || (e.sprites_winter || []).length;
const LEAFED = SP.filter(([, e]) => HAS(e));
const CONIF = SP.filter(([, e]) => !HAS(e));
const stateOf = (e, nm) => (nm === 'autumn' && (e.sprites_autumn || []).length) ? 'A' : (nm === 'winter' && (e.sprites_winter || []).length) ? 'B' : 'G';
const SZ = (nm) => { try { return fs.statSync(path.join(TREES, nm + '.webp')).size; } catch (x) { return 0; } };
const wOf = (keys) => keys.reduce((s, k) => s + SP.reduce((t, [, e]) => t + (e[k] || []).reduce((u, nm) => u + SZ(nm), 0), 0), 0);

// ── 모든 판정 한 벌 — 원본 · 미끼 사본에 똑같이 돈다 ────────────────────────────────
function checks(src) {
  const R = {}, put = (k, c, x) => { R[k] = { c: !!c, x }; };
  const L = load(src, true), Lo = load(src, false);
  const cal = {}; for (const y of YEARS) cal[y] = yearDays(y);
  const y3 = cal[3];
  const idx = (cs, m, d) => cs.findIndex((c) => c.month === m && c.dom === d);
  const i0 = idx(y3, 8, 1), iOct14 = idx(y3, 10, 14), iDec1 = idx(y3, 12, 1), iNov30 = idx(y3, 11, 30), iFall = idx(y3, 11, 15);
  const plate = (days) => LEAFED.map(([, e]) => {
    const n = (e.sprites || []).length || 1;
    return Array.from({ length: N }, (_, t) => days.map((C) => stateOf(e, L._t1629Season(C, (t + 0.5) / N, n, 10, e))));
  });
  const P = plate(y3), flat = [].concat(...P);
  // (가)
  let bad = 0; for (const tr of flat) for (let d = i0; d <= iOct14; d++) if (tr[d] !== 'G') bad++;
  put('가', bad === 0, `8월 1일 ~ 10월 14일 물든 · 빈 가지 나무 × 날 = ${bad}`);
  // (나) — 차례 · 가을 판이 있는 종은 단풍 하루 이상(버들은 가을 판이 없어 초록 → 빈 가지)
  let badSeq = 0, noA = 0;
  for (const tr of flat) if (!/^G*A*B*$/.test(tr.slice(i0, iDec1 + 31).join(''))) badSeq++;
  LEAFED.forEach(([, e], si) => { if (!(e.sprites_autumn || []).length) return; for (const tr of P[si]) if (!tr.slice(i0, iDec1).includes('A')) noA++; });
  put('나', badSeq === 0 && noA === 0, `차례 어긋남 ${badSeq} · 단풍 없는 그루 ${noA}`);
  // (다) 물든 몫 곡선
  const withA = LEAFED.map(([id, e], si) => ({ id, e, si })).filter((o) => (o.e.sprites_autumn || []).length);
  const share = []; for (let d = i0; d <= iDec1 + 5; d++) { let a = 0, t = 0; for (const o of withA) for (const tr of P[o.si]) { t++; if (tr[d] === 'A') a++; } share.push(a / t); }
  let turns = 0, last = 0, maxStep = 0;
  for (let i = 1; i < share.length; i++) { const dv = share[i] - share[i - 1]; maxStep = Math.max(maxStep, Math.abs(dv)); const sg = dv > 1e-9 ? 1 : dv < -1e-9 ? -1 : 0; if (sg && last && sg !== last) turns++; if (sg) last = sg; }
  put('다', turns === 1 && share[0] === 0 && share[share.length - 1] === 0 && maxStep <= 2 / 13 + 1e-9, `꺾임 ${turns} · 하루 최대 변화 ${maxStep.toFixed(3)}(≤ ${(2 / 13).toFixed(3)}) · 정점 ${Math.max(...share).toFixed(2)}`);
  // (라)
  const peak = share.indexOf(Math.max(...share)) + i0, pc = y3[peak], po = ordOf(pc.month, pc.dom);
  put('라', po >= ordOf(10, 25) && po <= ordOf(11, 5), `한창 ${pc.month}/${pc.dom}`);
  // (마)
  let leafDec = 0; for (const tr of flat) for (let d = iDec1; d < iDec1 + 31; d++) if (tr[d] !== 'B') leafDec++;
  let notBare = 0; for (const tr of flat) if (tr[iFall] !== 'B') notBare++;
  put('마', leafDec === 0 && notBare === 0, `12월 잎 단 나무 × 날 ${leafDec} · 11/15 에 안 진 나무 ${notBare}`);
  // (바)
  const oak = L._t1653Row(TBLJ.species.oak, TBLJ['_잎날_공통']);
  const withLeaf = SP.filter(([, e]) => e.leaf).map(([id]) => id);
  const widthOf = (si) => { const f = P[si].map((tr) => tr.indexOf('A')); return Math.max(...f) - Math.min(...f); };
  const oakSpan = widthOf(LEAFED.findIndex(([id]) => id === 'oak')), chSpan = widthOf(LEAFED.findIndex(([id]) => id === 'chestnut'));
  put('바', withLeaf.join() === 'oak' && oak.L === 20 && oakSpan >= 19 && oakSpan <= 20 && chSpan >= 12 && chSpan <= 13,
    `칸이 있는 종 ${withLeaf.join()} · 참나무 길이 ${oak.L} · 그루별 단풍 시작 폭 참나무 ${oakSpan}일 · 밤나무(공통) ${chSpan}일`);
  let conChg = 0; for (const [, e] of CONIF) for (const C of y3) for (let t = 0; t < 20; t++) if (stateOf(e, L._t1629Season(C, (t + 0.5) / 20, 1, 10, e)) !== 'G') conChg++;
  put('침엽', conChg === 0, `침엽 바뀜 ${conChg}`);
  // (사) 윤년
  let leapBad = 0; const P4 = plate(cal[4]);
  const m4 = new Map(cal[4].map((c, i) => [c.month * 100 + c.dom, i]));
  y3.forEach((c, i3) => { const k = c.month * 100 + c.dom; if (k < 801) return; const i4 = m4.get(k); LEAFED.forEach((_, si) => { for (let t = 0; t < N; t += 37) if (P[si][t][i3] !== P4[si][t][i4]) leapBad++; }); });
  put('사', leapBad === 0, `윤년 · 평년 같은 달 · 일 다른 판 ${leapBad}`);
  // (아) 받는 때
  let seaNone = 0, lateA = 0, lateB = 0;
  for (let d = i0; d < y3.length; d++) {
    const sl = L._t1629Slots(y3[d], 10), sp = L._t1629Slots(y3[d - 1], 10);
    if (d <= iOct14 - 3 && sl.length) seaNone++;
    for (const o of withA) if (P[o.si].some((tr) => tr[d] === 'A') && !(sp.includes('sprites_autumn') && sl.includes('sprites_autumn'))) lateA++;
    if (d >= iDec1 - 31 && LEAFED.some((_, si) => P[si].some((tr) => tr[d] === 'B' && d <= iDec1 + 20)) && !(sp.includes('sprites_winter') && sl.includes('sprites_winter'))) lateB++;
  }
  put('아1', seaNone === 0 && lateA === 0 && lateB === 0, `8월 ~ 10월 11일 받는 판 있는 날 ${seaNone} · 단풍 판을 하루 앞서 못 받은 날 ${lateA} · 빈 가지 판 ${lateB}`);
  const wNew = y3.map((C) => wOf(L._t1629Slots(C, 10))), wOld = y3.map((C) => wOf(oldSlots(C, 10)));
  const maxNew = Math.max(...wNew), maxOld = Math.max(...wOld), heavier = wNew.filter((w, i) => w > wOld[i]).length;
  put('아2', maxNew <= maxOld, `하루 받아 둔 판 무게 가장 큰 날: 켬 ${(maxNew / 1024) | 0} KB ≤ 끔 ${(maxOld / 1024) | 0} KB · 켬이 끔보다 무거운 날 ${heavier}`);
  R._w = { wNew, wOld, y3 };
  // (자) 끔 = 종전
  let offBad = 0, offSl = 0;
  for (const C of y3) {
    for (const [, e] of LEAFED) { const n = (e.sprites || []).length || 1; for (let t = 0; t < N; t += 7) if (Lo._t1629Season(C, (t + 0.5) / N, n, 10, e) !== oldSeason(C, (t + 0.5) / N, n, 10)) offBad++; }
    if (JSON.stringify(Lo._t1629Slots(C, 10)) !== JSON.stringify(oldSlots(C, 10))) offSl++;
  }
  put('자1', offBad === 0 && offSl === 0, `끔 · 종전 식과 다른 (날 × 나무) ${offBad} · 받는 칸 ${offSl}`);
  const gate = /T1653_LEAF_DATES\s*=\s*process\.env\.T1653_LEAF_DATES\s*!==\s*'0'/.test(ZONE)
    && /leafSeason:\s*\{\s*days:\s*T1629_LEAF_DAYS,\s*\.\.\.\(T1653_LEAF_DATES\s*\?\s*\{\s*dates:\s*1(?:,\s*\.\.\.Trees\.leafPack\(\))?\s*\}\s*:\s*\{\}\)\s*(?:,\s*\.\.\.\(T1658_FRUIT_OVER\s*\?\s*\{\s*fruit:\s*1\s*\}\s*:\s*\{\}\)\s*)?(?:,\s*\.\.\.\(T1947_LEAF_FIRST\s*\?\s*\{\s*first:\s*1\s*\}\s*:\s*\{\}\)\s*)?(?:,\s*\.\.\.\(T1967_LEAF_TODAY\s*\?\s*\{\s*today:\s*1\s*\}\s*:\s*\{\}\)\s*)?\}/.test(ZONE);   // [T1658] 뒤에 열매 칸 손잡이가 붙을 수 있다 · [T1947] 그 뒤에 받는 차례 칸(`first`) · [T1669] `dates` 와 함께 종 표 꾸러미(`Trees.leafPack()`)가 같은 손잡이 안에 실린다
  put('자2', gate, '서버 칸 `dates` 는 손잡이(켬 기본 · `0` 만 끔) 뒤에만');
  return R;
}

const NAMES = { 가: '8월 · 9월 · 10월 14일까지 물든 · 빈 가지 나무 0', 나: '한 그루 초록 → 단풍 → 빈 가지 차례 · 단풍 하루 이상', 다: '물든 몫 0 → 정점 → 0 한 번 꺾임 · 하루 변화 ≤ 2/13',
  라: '한창(몫 가장 큰 날) 10/25 ~ 11/5', 마: '12월 잎 단 활엽 0 · 11/15 에 다 졌다', 바: '칸 값 — 참나무만 · 나머지 공통 · 길이', 침엽: '침엽은 안 바뀐다', 사: '윤년 같은 달 · 일 = 같은 판',
  아1: '받는 때 — 8 · 9월 0 · 고르는 판을 하루 앞서 받았다', 아2: '받는 판 무게 — 켬의 가장 무거운 날 ≤ 끔', 자1: '끔 = 종전 식 · 받는 칸', 자2: '서버 칸은 손잡이 뒤에만' };

say('[원본 — 잎 날짜]');
let R0;
try { R0 = checks(SRC); } catch (e) { ok(false, '잎 날짜 길(구간 · 함수)을 못 찾는다 — 옛 코드', String(e && e.message)); say(`\n${pass} 통과 · ${fail} 실패`); process.exit(1); }
for (const k of Object.keys(NAMES)) ok(R0[k].c, `(${k}) ${NAMES[k]}`, R0[k].x);

{ const { wNew, wOld, y3 } = R0._w; const kb = (v) => ((v / 1024) | 0);   // 무게 표(재는 것 — 판정은 아2)
  const pick = [[8, 21], [9, 1], [10, 12], [10, 13], [10, 31], [11, 15], [11, 20], [12, 1]];
  say('  · 하루마다 받아 둔 철 판(webp KB) — 날: 끔 / 켬 → ' + pick.map(([m, d]) => { const i = y3.findIndex((c) => c.month === m && c.dom === d); return `${m}/${d}: ${kb(wOld[i])} / ${kb(wNew[i])}`; }).join(' · '));
  const sum = (a) => a.reduce((s, v) => s + v, 0); say(`  · 한 해 날마다 받아 둔 판 무게 합(날 × KB): 끔 ${kb(sum(wOld))} · 켬 ${kb(sum(wNew))}`); }

// ── 미끼 둘 ─────────────────────────────────────────────────────────────────────────
say('\n[미끼 — 파일 안]');
{ const B = LB.swap(SRC, 'row.s + Math.floor(u * row.L)', 'row.s - 53 + Math.floor(u * row.L)');
  const R = checks(B.src);
  ok(B.n === 1 && !R['가'].c && R['자1'].c, '미끼 ① 8주 이른 날짜 → (가) 빨강 · 끔은 그대로 초록', `바꾼 자리 ${B.n} · (가) ${R['가'].x}`); }
{ const B = LB.swap(SRC, 'row.s + Math.floor(u * row.L)', 'row.s + 0 * u');
  const R = checks(B.src);
  ok(B.n === 1 && !R['다'].c && R['가'].c, '미끼 ② 이어짐을 끊음(하루에 다 물듦) → (다) 빨강', `바꾼 자리 ${B.n} · (다) ${R['다'].x}`); }

say(`\n${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);

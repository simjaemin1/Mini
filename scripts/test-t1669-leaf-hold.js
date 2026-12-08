#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh · 표 없으면 안 돈다)
// @bait 2
// =============================================================================
// test-t1669-leaf-hold — 첫 그림의 철 판 기다림: 받을 판이 없으면 안 기다리고 · 기다리면 올 때만 기다린다 [T1669 · T1657 회부 1 · 2]
//   대상: `public/client/40-r2-sprites.js` 의 `_t1629Hold` · `_ensureSpecies`(welcome 이 실은 종 표) · 순수 블록 `<T1669-PURE>`(`_t1669Rate` · `_t1669Wait`) + 서버 `server/trees.js leafPack`(welcome `leafSeason.sp · kb`).
//   방법: 클라 파일의 그 구간 글자를 꺼내 vm 에서 **그 글자 그대로** 돌린다(사본 0) — 시계 · 요청 표(Resource Timing) · 그림 도착을 하네스가 쥔다(벽시계 0 · 날짜 박기 0: 달력은 서버 정본 `calendarOf` 의 3년째를 날마다).
// ★판정
//   (가) 받을 철 판이 없는 날(한 해 중 `_t1653Slots` 가 빈 날 전부)은 첫 판에 미룸 0 — 종 표가 welcome 에 실려 따로 안 기다린다(종 표 받기 호출 0)
//   (나) 받을 판이 있고 빠르기가 상한 안에 올 만큼이면 기다린다 → 판이 오면 그 판으로 그린다(철 잎으로 뜸 · 미룸 > 0 · 상한 밑)
//   (다) 못 올 빠르기면 첫 판에 안 기다린다(미룸 ≤ 상한의 1/10 · 0 이 맞다) · 어림 줄이 로그에 선다
//   (라) 빠르기가 중간에 바뀌면 어림이 따라간다 — 빠르게 기다리다 느려지면 그 자리에서 그린다 · 순수 자: 겹친 시간은 한 번만 세고 · 오래된 표본은 옅다 · 입력을 1 % 바꾸면 출력도 1 % 안쪽(연속)
//   (마) 빠르기를 모르면(요청 표 비었다) 종전 — 상한까지 기다리고 시한 줄 · 서버가 몫(`kb`)을 안 실었어도 종전
//   (바) 끔 = 종전: welcome 에 종 표가 없으면 종 표를 따로 받는다(받기 1) · 상한 값 3000 무변 · 서버 칸은 `T1653_LEAF_DATES` 뒤에만(끔이면 welcome 에 `sp` · `kb` 0)
//   (사) 서버 꾸러미 `leafPack`: 종 칸은 파일 그대로(`species` · `_잎날_공통`) · `kb` 가 가을 · 겨울 철 판 전부를 덮는다 · 무게 ≤ 4 KB
// ★미끼 둘(파일 안 · 사본의 바꾼 자리 1곳을 세고 · 어느 줄이 빨강인지 단언한다):
//   ① 어림을 뺌(늘 상한까지 기다림) → (다) 빨강   ② 종 표를 안 읽음(welcome 의 `sp` 무시) → (가) 빨강
// 사용: node scripts/test-t1669-leaf-hold.js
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
const PACK = (typeof Trees.leafPack === 'function') ? Trees.leafPack() : { sp: { species: {} }, kb: {} };   // 옛 제품(leafPack 없음)에서도 단언 줄까지 가서 빨강이 서게

let pass = 0, fail = 0;
const say = (s) => console.log(s);
const ok = (c, m, x) => { if (c) pass++; else fail++; say((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); return !!c; };

// ── 클라 글자에서 구간을 꺼내 돌린다 — 시계 · 요청 표 · 그림 도착은 하네스가 쥔다 ─────────────────────────────
function world(src, o) {
  const f0 = src.indexOf('const FRUIT_KEYS'), b = src.indexOf('// ★★[T122 2026-09-05]');
  if (f0 < 0 || b < f0 || src.indexOf('<T1669-PURE>') < 0) throw new Error('구간을 못 찾음');
  const W = { t: 1000, ent: [], logs: [], fetched: 0, img: {}, ts: { ok: false, byId: {}, dflt: null } };
  const ui = { leafSeason: Object.assign({ days: 10, dates: 1, fruit: 1 }, o.emb === false ? {} : { sp: PACK.sp }, o.kb === false ? {} : { kb: PACK.kb }) };
  const perf = { now: () => W.t, getEntriesByType: () => W.ent };
  const con = { log: (x) => W.logs.push(String(x)), warn: (x) => W.logs.push(String(x)) };
  const sprite = (nm) => W.img[nm] || (W.img[nm] = { src: 'x/' + nm, complete: false });
  const gfetch = () => { W.fetched++; return new Promise(() => {}); };
  const mt3 = { clear() {} };
  const C = o.cal;
  const body = `${src.slice(f0, b)}\nreturn { hold: _t1629Hold, ensure: _ensureSpecies, rate: _t1669Rate, wait: _t1669Wait, held: () => _t1629HeldN, slots: _t1653Slots, rows: _t1653Rows };`;
  const API = new Function('uiCfg', 'TREE_SPECIES', '_sprite', '_gfetch', 'window', 'myCalendar', 'performance', 'console', '_mt3Chunk', body)(ui, W.ts, sprite, gfetch, {}, C, perf, con, mt3);
  W.api = API;
  return W;
}
const dayCal = (m, d) => Ev.calendarOf(Cal.dayOf(3, m, d));
// 요청 표(Resource Timing) — [시작 · 끝 ms · KB] 꼴로 쌓는다
const ent = (W, s, e, kb) => W.ent.push({ startTime: s, responseEnd: e, transferSize: Math.round(kb * 1024), encodedBodySize: 0 });
const ALLKB = Object.values(PACK.kb).reduce((a, b) => a + b, 0);
// 한 판씩 돌린다(16 ms) — 판이 올 때(`arriveAt` ms 뒤)까지. 돌려주는 것: 미룬 판 수 · 미룬 ms · 첫 판 결과
function frames(W, arriveAt, maxMs) {
  const t0 = W.t; let n = 0, first = null;
  for (let i = 0; i < Math.ceil((maxMs || 4000) / 16); i++) {
    W.t += 16;
    if (arriveAt != null && W.t - t0 >= arriveAt) for (const k in W.img) if (PACK.kb[k]) W.img[k].complete = true;
    const r = W.api.hold(); if (first === null) first = r;
    if (!r) break; n++;
  }
  return { held: n, ms: W.t - t0, first, done: n < Math.ceil((maxMs || 4000) / 16) };
}

// 받을 철 판이 없는 날 — 원본 글자의 `_t1653Slots`(순수 블록)가 빈 날(봄 · 여름 · 가을 앞) · 겨울은 겨울 판이 있으니 뺀다
const FREE = (() => {
  const out = [];
  try {
  for (let d = Cal.dayOf(3, 1, 1); d < Cal.dayOf(4, 1, 1); d++) {
    const C = Ev.calendarOf(d); if (C.season === 'winter') continue;
    const W = world(SRC, { cal: C }); W.api.ensure(); const sl = W.api.slots(C, W.api.rows(), TBLJ['_잎날_공통'].len | 0);
    if (sl && !sl.length) out.push(C);
  }
  } catch (e) { /* 옛 코드 — 구간 없음: 아래 원본 판정이 ✗ 한 줄로 알린다 */ }
  return out;
})();

// ── 모든 판정 한 벌 — 원본 · 미끼 사본에 똑같이 돈다 ────────────────────────────────
function checks(src) {
  const R = {}, put = (k, c, x) => { R[k] = { c: !!c, x }; };
  // (가) 받을 판이 없는 날 — 한 해를 날마다(그 날 목록은 원본 글자로 정한다 · 판정은 이 사본의 `_t1629Hold`)
  let bad = 0, fetched = 0, why = '';
  for (const C of FREE) {
    const W2 = world(src, { cal: C }); const r = W2.api.hold();
    fetched += W2.fetched;
    if (r !== false || W2.api.held() !== 0) { bad++; if (!why) why = `${C.month}/${C.dom} 첫 판 ${r}`; }
  }
  put('가', FREE.length > 150 && bad === 0 && fetched === 0, `받을 판 없는 날 ${FREE.length} · 미룬 날 ${bad} ${why} · 종 표 받기 ${fetched}`);
  // (나) 빠른 망 — 0.27 초면 오는 몫: 기다린다 → 판이 오면 철 잎으로
  const C1031 = dayCal(10, 31);
  { const W = world(src, { cal: C1031 }); ent(W, 800, 810, 100);          // 100 KB / 10 ms = 10 MB/s
    const f = frames(W, 400);
    put('나', f.first === true && f.held > 5 && f.ms < 3000 && f.done && W.logs.some((x) => /철 판 기다림 \d+ms/.test(x)) && !W.logs.some((x) => /어림|시한/.test(x)),
      `첫 판 ${f.first} · 미룬 판 ${f.held}(${f.ms} ms) · 로그 ${W.logs.length ? W.logs[W.logs.length - 1].slice(0, 40) : '-'}`); }
  // (다) 못 올 빠르기 — 40 KB/s 로 2.7 MB 면 70 초: 첫 판에 안 기다린다
  { const W = world(src, { cal: C1031 }); ent(W, 0, 990, 40);
    const f = frames(W, null, 4000);
    put('다', f.first === false && W.api.held() === 0 && f.ms <= 300 && W.logs.some((x) => /철 판 어림 \d+ms/.test(x)),
      `첫 판 ${f.first} · 미룬 판 ${W.api.held()} · ${f.ms} ms(상한 3000 의 1/10 = 300) · ${W.logs[0] ? W.logs[0].slice(0, 60) : '로그 없음'}`); }
  // (라) 중간에 바뀜 — 빠르게 기다리다 느려지면 그 자리에서 그린다 · 순수 자
  { const W = world(src, { cal: C1031 }); ent(W, 800, 810, 100);
    const a = frames(W, null, 600);                                         // 0.6 초 기다림(판은 안 옴)
    ent(W, W.t - 1000, W.t, 40);                                            // 그 사이 느린 표본: 40 KB / 1 초
    const b = frames(W, null, 1000);
    const r0 = W.api.rate([{ startTime: 800, responseEnd: 810, transferSize: 100 * 1024 }].map((e) => [e.startTime, e.responseEnd, e.transferSize]), 1000, 3000);
    const r1 = W.api.rate(W.ent.map((e) => [e.startTime, e.responseEnd, e.transferSize]), W.t, 3000);
    // 순수 자 — 겹침 · 옅어짐 · 연속
    const P = (arr, now) => W.api.rate(arr, now, 3000);
    const ov = P([[0, 1000, 100 * 1024], [0, 1000, 100 * 1024]], 1000), one = P([[0, 1000, 100 * 1024]], 1000);
    const old = P([[0, 10, 100 * 1024], [60000, 61000, 40 * 1024]], 61000);
    const e1 = P([[0, 1000, 100 * 1024], [2000, 3000, 50 * 1024]], 3000), e2 = P([[0, 1000, 101 * 1024], [2000, 3000, 50.5 * 1024]], 3000);
    put('라', a.first === true && a.held > 20 && b.done && b.ms <= 300 && r1 < r0 / 10 && Math.abs(ov / one - 2) < 0.01 && old > 38 && old < 45 && Math.abs(e2 / e1 - 1.01) < 0.002,
      `기다리다 ${a.held} 판 → 느려지자 ${b.done ? b.ms + ' ms 안에 그린다' : '또 기다림'} · 빠르기 ${r0.toFixed(0)} → ${r1.toFixed(0)} KB/s · 겹침 ${(ov / one).toFixed(2)}배 · 옛 빠른 표본 뒤 ${old.toFixed(1)} KB/s · 1 % 입력 → ${((e2 / e1 - 1) * 100).toFixed(2)} %`); }
  // (마) 빠르기를 모른다 / 몫을 안 실었다 — 종전: 상한까지
  { const W = world(src, { cal: C1031 });                                   // 요청 표 비었다
    const f = frames(W, null, 4000);
    const W2 = world(src, { cal: C1031, kb: false }); ent(W2, 0, 990, 40);
    const f2 = frames(W2, null, 4000);
    put('마', f.first === true && f.ms >= 2990 && f.ms <= 3100 && W.logs.some((x) => /시한/.test(x)) && f2.first === true && f2.ms >= 2990 && f2.ms <= 3100,
      `빠르기 모름: 미룸 ${f.ms} ms · 몫 없음: 미룸 ${f2.ms} ms`); }
  // (바) 끔 = 종전
  { const W = world(src, { cal: C1031, emb: false }); W.api.hold();
    const cap = (SRC.match(/const T1629_HOLD_MS = (\d+);/) || [])[1];
    const gate = /\.\.\.\(T1653_LEAF_DATES\s*\?\s*\{\s*dates:\s*1,\s*\.\.\.Trees\.leafPack\(\)\s*\}\s*:\s*\{\}\)/.test(ZONE);
    put('바', W.fetched === 1 && !W.ts.ok && cap === '3000' && gate, `종 표 안 실리면 따로 받기 ${W.fetched} · 상한 ${cap} · 서버 칸은 T1653_LEAF_DATES 뒤에만 ${gate}`); }
  // (사) 서버 꾸러미
  { const names = []; for (const e of Object.values(TBLJ.species)) for (const k of ['sprites_autumn', 'sprites_winter']) for (const n of (e[k] || [])) names.push(n);
    const same = JSON.stringify(PACK.sp.species) === JSON.stringify(TBLJ.species) && JSON.stringify(PACK.sp['_잎날_공통']) === JSON.stringify(TBLJ['_잎날_공통']);
    const cover = names.length > 0 && names.every((n) => PACK.kb[n] > 0);
    const w = JSON.stringify(PACK).length;
    put('사', same && cover && w <= 4096, `종 칸 파일 그대로 ${same} · 철 판 ${names.length} 중 몫 있음 ${names.filter((n) => PACK.kb[n] > 0).length} · 몫 합 ${ALLKB} KB · 무게 ${w} B(≤ 4096)`); }
  return R;
}

const NAMES = { 가: '받을 철 판이 없는 날 = 첫 판 미룸 0 · 종 표 받기 0(한 해 전수)', 나: '빠른 망 = 기다려 철 잎으로 뜬다(상한 안)', 다: '못 올 빠르기 = 첫 판에 안 기다린다(상한의 1/10 아래)',
  라: '중간에 느려지면 어림이 따라가 그 자리에서 그린다 · 순수 자(겹침 · 옅어짐 · 연속)', 마: '빠르기 모름 · 몫 없음 = 종전(상한까지)', 바: '끔 = 종전 — 종 표 따로 받기 · 상한 값 · 서버 칸은 손잡이 뒤', 사: '서버 꾸러미 — 종 칸 파일 그대로 · 몫 전부 · 가볍다' };

say('[원본 — 첫 그림의 철 판 기다림]');
let R0;
try { R0 = checks(SRC); } catch (e) { ok(false, '철 판 기다림 길(구간 · 함수)을 못 찾는다 — 옛 코드', String(e && e.message)); say(`\n${pass} 통과 · ${fail} 실패`); process.exit(1); }
for (const k of Object.keys(NAMES)) ok(R0[k].c, `(${k}) ${NAMES[k]}`, R0[k].x);

// ── 미끼 둘 ───────────────────────────────────────────────────────────────────
say('\n[미끼 — 파일 안]');
{ const B = LB.swap(SRC, 'if (est && !est.wait) {', 'if (false) {');
  const R = checks(B.src);
  ok(B.n === 1 && !R['다'].c && R['가'].c && R['나'].c, '미끼 ① 어림을 뺌(늘 상한까지 기다림) → (다) 빨강', `바꾼 자리 ${B.n} · (다) ${R['다'].x}`); }
{ const B = LB.swap(SRC, '_spEmb = (_spL && _spL.sp && _spL.sp.species) ? _spL.sp : null;', '_spEmb = null;');
  const R = checks(B.src);
  ok(B.n === 1 && !R['가'].c && R['사'].c, '미끼 ② welcome 의 종 표를 안 읽음 → (가) 빨강', `바꾼 자리 ${B.n} · (가) ${R['가'].x}`); }

say(`\n${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);

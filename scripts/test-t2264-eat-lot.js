#!/usr/bin/env node
// @regress
// @bait 2   ← 미끼 둘(먹기의 묶음 고르기를 오래된 것부터로 되돌림 · 말리기 표의 `fromAny` 를 걷음) — 미끼 판정 줄 2개 · 바꾼 자리 다 1
// === scripts/test-t2264-eat-lot.js — T2264 먹을 묶음 고르기(서버 `eat` 의 `lotDay` · `lotK`) + 말리기 표의 말릴 날것 목록(`fromAny`) ===
//
// ★왜 [PM 12-14 · T2254 (b)(c)] 서버 먹기는 늘 오래된 묶음부터(`lots.consume`)라 맨 앞 묶음이 시들면 플레이어가 성한 묶음을 먹을 길이 없었다.
//   내려놓기(`tryDropItem` ②)는 이미 묶음을 고른다(`consumeFrom`) — 먹기도 같은 길로. 묶음을 안 고른 먹기는 종전 그대로(값 무변).
//   말리기 차림표(`preserveMenuPayload`)는 종 집합(`dry_fish.from` 배열)을 첫 종 하나로 접어 보냈다 — 전체 목록을 덧붙인다(종전 칸 그대로).
//
//  ① 묶음 골라 먹기 — 그 묶음만 1 줄고 다른 묶음은 그대로 · 허기 = 표 허기 × 그 묶음 f 의 영양 배율 · 배탈 양 = kg × (1 − 그 묶음 f)
//  ② 안 고른 먹기 — main 의 `server/zone.js`(origin/main · 메모리에서 같은 이름으로 컴파일)와 상태(가방 · 묶음 · 허기 · 배탈 · 알림)가 바이트 같음
//  ③ 없는 묶음 — "그 묶음은 비었습니다." · 아무것도 안 바뀜
//  ④ 말리기 표 — `dry_fish` 에 `fromAny` = `PRESERVE.dry_fish.from` 전부 · 그 밖 칸은 main 과 바이트 같음
//  ⑤ 받는 문 — `eat` 쪽지의 `lotDay` · `lotK` 를 `doEat` 에 넘긴다(글자 단언)
//
// 실행: node scripts/test-t2264-eat-lot.js      (존을 서너 번 띄운다 — 판당 몇 초)
'use strict';
if (require.main === module) require('./lib-port').noCentral();
// ★[T2289] 견줄 'main' = T2264 가 갈라 나온 main 55b33de0f 로 못 박음 — origin/main 을 읽던 것은 land1166(T2264 가 main 에 들어감) 뒤 ④ "main 엔 fromAny 없음"이 main 에서도 빨강이 됐다(얕은 클론이면 `git fetch --unshallow` 가 들어야 함)
const T2264_BASE = '55b33de0f';
const path = require('path');
const fs = require('fs');
const { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..');
const SV = (p) => path.join(ROOT, 'server', p);

if (process.env.T2264_SUB) {
  const TMP = `/tmp/t2264-eat-lot-${process.pid}.db`;
  for (const f of [TMP, TMP + '-wal', TMP + '-shm']) { try { fs.unlinkSync(f); } catch (e) {} }
  process.env.ZONE_ID = 'hanbando';
  process.env.PORT = String(require('./lib-port').port(42400));
  process.env.DB_PATH = TMP;
  process.env.ENABLE_VILLAGES = '0'; process.env.ENABLE_WILDLIFE = '0'; process.env.ENABLE_BANDITS = '0'; process.env.ENABLE_ROADS = '0';
  const _log = console.log; console.log = () => {}; console.warn = () => {}; console.error = () => {};
  // 존 원본 — 'cur' = 작업 나무 · 'main' = origin/main 글자 · 그 밖 = 미끼(작업 나무 글자를 바꿈)를 같은 파일 이름으로 컴파일(상대 require 그대로)
  const Module = require('module');
  const file = SV('zone.js');
  let src = process.env.T2264_SUB === 'main' ? execFileSync('git', ['show', T2264_BASE + ':server/zone.js'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 28 }) : fs.readFileSync(file, 'utf8');
  if (process.env.T2264_FROM) src = src.split(process.env.T2264_FROM).join(process.env.T2264_TO || '');
  const m = new Module(file, module); m.filename = file; m.paths = Module._nodeModulePaths(path.dirname(file));
  require.cache[file] = m; m._compile(src, file); m.loaded = true;
  const H = m.exports.__testBind();
  H.__e2eFreezeZoneDay(true);
  const notes = [];
  const mkP = (tag) => ({ pid: `p_${tag}`, playerId: `anon_t2264_${tag}`, name: '먹보', persistent: false,
    x: 5000, y: 5000, floor: 0, hp: 100, maxHp: 100, hunger: 30, thirst: 100, lastDamagedAt: 0,
    inventory: {}, toolItems: [], equipment: [], equipSlots: {}, craftSkill: {}, oreLedger: {}, oreCarry: {}, dishes: [], lots: {},
    isNpc: false, isDown: false, vx: 0, vy: 0,
    ws: { readyState: 1, send: (s) => { try { const o = JSON.parse(s); if (o.type === 'notice') notes.push(o.text); } catch (e) {} } } });
  const today = H.zoneGameDay();
  const ITEM = 'grilled_crucian' in H.FOOD_EFFECTS ? 'grilled_crucian' : 'meat_raw';
  // 묶음 셋 — 오래된 것이 시듦(f 0.4) · 가운데 f 0.7 · 새것 f 0.95(날짜는 줄마다 달리)
  const give3 = (p) => {
    const L = H.Spoil.shelfOf(ITEM);
    p.inventory[ITEM] = 6;
    H.Lots.moveIn(p, ITEM, [{ d: today - 3, n: 2, e: L * (1 - 0.4), t: today }, { d: today - 2, n: 2, e: L * (1 - 0.7), t: today }, { d: today - 1, n: 2, e: L * (1 - 0.95), t: today }], today, 0, 'carry');
  };
  const snap = (p) => JSON.parse(JSON.stringify({ inv: p.inventory, lots: H.Lots.of(p, ITEM).map((l) => ({ d: l.d, n: l.n, e: l.e })), hunger: p.hunger, sick: p.body && p.body.sick ? { P: p.body.sick.P, B: p.body.sick.B } : null, hp: p.hp }));
  const out = { item: ITEM, kg: H.Weights.kgOfOrDefault(ITEM), eff: H.FOOD_EFFECTS[ITEM] };
  // ② 안 고른 먹기(두 번)
  const a = mkP('a'); give3(a); notes.length = 0;
  H.doEat(a, ITEM, 1); H.doEat(a, ITEM, 1);
  out.plain = Object.assign(snap(a), { notes: notes.slice() });
  if (process.env.T2264_SUB !== 'main') {
    // ① 묶음 골라 먹기 — 새것(f 0.95)
    const b = mkP('b'); give3(b);
    const pre = snap(b);
    const lots0 = H.Lots.of(b, ITEM).map((l) => ({ d: l.d, k: l.t, f: H.Spoil.freshnessOf(ITEM, H.Spoil.exposureOf(l, today)) }));
    notes.length = 0;
    H.doEat(b, ITEM, 1, undefined, { lotDay: today - 1 });
    out.pick = { pre, post: snap(b), lots0, notes: notes.slice() };
    // ③ 없는 묶음
    const c = mkP('c'); give3(c);
    const preC = snap(c); notes.length = 0;
    H.doEat(c, ITEM, 1, undefined, { lotDay: today - 9 });
    out.none = { pre: preC, post: snap(c), notes: notes.slice() };
  }
  // ④ 말리기 표
  out.menu = H.preserveMenuPayload();
  out.dryFrom = H.Spoil.PRESERVE.dry_fish ? H.Spoil.PRESERVE.dry_fish.from : null;
  out.nutr = { f95: H.Spoil.nutritionMult(0.95) };
  console.log = _log;
  console.log('@@' + JSON.stringify(out));
  for (const f of [TMP, TMP + '-wal', TMP + '-shm']) { try { fs.unlinkSync(f); } catch (e) {} }
  process.exit(0);
}

let pass = 0, fail = 0;
const ok = (c, name, info) => { if (c) { pass++; console.log(`  ✓ ${name}`); } else { fail++; console.log(`  ✗ ${name}${info != null ? '  ' + info : ''}`); } };
const run = (sub, from, to) => {
  const env = Object.assign({}, process.env, { T2264_SUB: sub });
  if (from) { env.T2264_FROM = from; env.T2264_TO = to; }
  const txt = execFileSync(process.execPath, [__filename], { env, cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 26, timeout: 180000 });
  const line = txt.split('\n').find((l) => l.startsWith('@@'));
  return JSON.parse(line.slice(2));
};
const checks = (R, M) => {
  const r = {};
  const P = R.pick;
  if (P) {
    const ln = (S, d) => (S.lots.find((l) => l.d === d) || { n: 0 }).n;
    const d0 = P.lots0.map((l) => l.d).sort((x, y) => x - y);
    const fNew = P.lots0.find((l) => l.d === d0[2]).f;
    r.pickOnly = ln(P.post, d0[2]) === ln(P.pre, d0[2]) - 1 && ln(P.post, d0[0]) === ln(P.pre, d0[0]) && ln(P.post, d0[1]) === ln(P.pre, d0[1]) && P.post.inv[R.item] === P.pre.inv[R.item] - 1;
    const gain = P.post.hunger - P.pre.hunger, want = Math.min(100, P.pre.hunger + R.eff.hunger * R.nutr.f95) - P.pre.hunger;
    r.pickHunger = Math.abs(gain - want) < 0.02 && Math.abs(fNew - 0.95) < 1e-6;
    const dose = P.post.sick ? P.post.sick.P - (P.pre.sick ? P.pre.sick.P : 0) : 0;
    r.pickDose = Math.abs(dose - R.kg * (1 - fNew)) < 1e-3;
    r.pickTxt = JSON.stringify({ pre: P.pre.lots, post: P.post.lots, gain, want, dose, need: R.kg * (1 - fNew), notes: P.notes });
    r.none = JSON.stringify(R.none.pre) === JSON.stringify(R.none.post) && R.none.notes.indexOf('그 묶음은 비었습니다.') >= 0;
    r.noneTxt = JSON.stringify(R.none.notes);
  }
  r.plainSame = JSON.stringify(R.plain) === JSON.stringify(M.plain);
  r.plainTxt = `${JSON.stringify(R.plain).slice(0, 300)} ↔ ${JSON.stringify(M.plain).slice(0, 300)}`;
  const dry = (R.menu || []).find((x) => x.key === 'dry_fish');
  r.fromAny = !!dry && Array.isArray(R.dryFrom) && JSON.stringify(dry.fromAny) === JSON.stringify(R.dryFrom) && R.dryFrom.length > 1;
  const strip = (L) => (L || []).map((x) => { const o = Object.assign({}, x); delete o.fromAny; return o; });
  r.menuSame = JSON.stringify(strip(R.menu)) === JSON.stringify(strip(M.menu)) && (M.menu || []).every((x) => x.fromAny === undefined);
  r.menuTxt = JSON.stringify(dry);
  return r;
};

console.log('── T2264 먹을 묶음 고르기 · 말릴 날것 목록 ──');
const M = run('main');
const R = run('cur');
const C = checks(R, M);
ok(C.pickOnly, '① 묶음 골라 먹기 — 고른 묶음만 1 줄고 다른 묶음 · 가방 수는 맞게', C.pickTxt);
ok(C.pickHunger, '① 허기 = 표 허기 × 고른 묶음 f(0.95)의 영양 배율', C.pickTxt);
ok(C.pickDose, '① 배탈 양 = kg × (1 − 고른 묶음 f)', C.pickTxt);
ok(C.plainSame, '② 묶음을 안 고른 먹기 — main 존과 상태 · 알림 바이트 같음(오래된 것부터)', C.plainTxt);
ok(C.none, '③ 없는 묶음 — "그 묶음은 비었습니다." · 아무것도 안 바뀜', C.noneTxt);
ok(C.fromAny, '④ 말리기 표 dry_fish 에 fromAny = PRESERVE.dry_fish.from 전부', C.menuTxt);
ok(C.menuSame, '④ 그 밖 칸은 main 과 바이트 같음(main 엔 fromAny 없음)');
const ZS = fs.readFileSync(SV('zone.js'), 'utf8');
ok(/msg\.type === 'eat'\) doEat\(player, msg\.item, msg\.amount, undefined, Number\.isFinite\(msg\.lotDay\) \? \{ lotDay: msg\.lotDay, lotK: msg\.lotK \} : undefined\)/.test(ZS), '⑤ 받는 문 — eat 쪽지의 lotDay · lotK 를 doEat 에 넘김');
{
  const b1 = run('bait', '    const r = _pick\n      ? Lots.consumeFrom(', '    const r = false\n      ? Lots.consumeFrom(');
  const n1 = ZS.split('    const r = _pick\n      ? Lots.consumeFrom(').length - 1;
  ok(n1 === 1 && !checks(b1, M).pickOnly, '★미끼 ① 먹기의 묶음 고르기를 오래된 것부터로 되돌리면(바꾼 자리 1) 빨강', `바꾼 자리 ${n1}`);
  const from2 = "               ...(Array.isArray(r0.from) ? { fromAny: r0.from.slice() } : {}) });";
  const b2 = run('bait', from2, '               });');
  const n2 = ZS.split(from2).length - 1;
  ok(n2 === 1 && !checks(b2, M).fromAny, '★미끼 ② 말리기 표의 fromAny 를 걷으면(바꾼 자리 1) 빨강', `바꾼 자리 ${n2}`);
}
console.log(`\n결과: ${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);

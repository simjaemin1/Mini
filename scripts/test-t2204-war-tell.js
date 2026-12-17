#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh)
// @bait 2
// === scripts/test-t2204-war-tell.js — 제 마을이 싸움에 들면 그 마을 플레이어가 안다(T2204 · 2026-12-13 · 손잡이 없음 · 알리기만) ===
//
// ★왜: T2189 — 선포 · 소집 · 행군 · 싸움 · 끝 · 노획 · 공물 어디에서도 그 마을 플레이어에게 알림 · 촌장 말 · 소식이 0 이었다.
//   고침(server/villages.js `_t2204*` 한 덩이 · 읽기만): 그 마을이 아는 때에 그 마을 가입자(접속 중) + 그 마을 땅 안 손님에게 notice,
//   그날 장부 사건 `WAR`(촌장 말 · 복귀 브리핑 · 마을 소식 — 접속 안 한 가입자는 다음 접속에 이 줄로).
// 지키는 것(픽스처: 꾸민 세 마을 — 치는 A · 막는 D · 무관 X · 싸움 한 번을 두 팔로 — 막는 쪽 짐 / 막는 쪽 이김):
//   ① 선포 = 치는 마을 가입자만 · 막는 마을은 아직 모른다(새 알림 0)
//   ② 원정군이 앞에 닿은 날 = 막는 마을 가입자 + 그 땅 안 손님이 받는다 · 무관 마을 땅 안 손님 · 아무 땅도 아닌 손님 · 접속 안 한 가입자는 0
//   ③ 막으러 모임 · 싸움 붙음 = 양쪽 마을에만
//   ④ 결판 줄의 수 = 장부 수(죽은 사람 = 정산 반환 · 끌려간 사람 = 포로 명부 · 먹을거리 = 진 쪽 곳간 먹을거리 줄어든 양)
//   ⑤ 원정군이 돌아온 날 = 치는 마을 · 장부 사건 WAR 줄(접속 안 한 가입자가 다음 접속 촌장 말로 받는 줄) 에 같은 수
//   ⑥ 읽기만 — 알림 함수(after · muster · engage)는 전쟁 칸 · 마을 곳간을 한 칸도 안 바꾼다 · 정산 반환 = 감싸지 않은 정산과 같음
//   ④ 의 먹을거리는 이긴 몸이 곳간 몫을 싣고 못 실은 몫을 돌려놓은 뒤의 수(손님 판 2 에서 결판 직후 수 1,083 ↔ 실제 338 로 어긋났던 것 — 알림을 몸 정리 뒤로)
//   ⑨ 조공 — 새 조공은 바치는 마을에 · 바친 날은 양쪽에 한 번
//   ⑧ 장부 WAR 줄은 그 마을에만(소문으로 막는 마을 · 먼 마을 촌장 말에 안 오름 — 손님 판 1 에서 남) · T476 토벌 셈(noWar)은 WAR 0
//   ⑦ 같은 날 돌격(닿은 날 daily 안에서 돌격 결단이 먼저 와 op 가 camp 를 건너뜀 — 손님 판 1 에서 실제로 남) — 앞에 닿음 알림은 돌격 알림 앞에 한 번만
//   미끼(아이 프로세스가 villages.js 사본을 싣는다): B1 받는 이를 존 모두로 ⇒ ② 빨강 · B2 알림 함수가 전쟁 칸을 씀 ⇒ ⑥ 빨강
// 실행: node scripts/test-t2204-war-tell.js
'use strict';
const path = require('path'), fs = require('fs'), Module = require('module');
const ROOT = path.join(__dirname, '..');
const CHILD = process.env.T2204_CHILD === '1', BAIT = process.env.T2204_BAIT || '';
const B1_FROM = '    if (mem || villageOfCell(Math.floor((+p.x || 0) / SZ), Math.floor((+p.y || 0) / SZ)) === vil) out.push(p);';
const B1_TO = '    out.push(p);';
const B2_FROM = 'function _t2204Of(w) { let r = _t2204W.get(w.id);';
const B2_TO = 'function _t2204Of(w) { w._t2204Seen = (w._t2204Seen | 0) + 1; let r = _t2204W.get(w.id);';

if (!CHILD) {
  let pass = 0, fail = 0; const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x ? `  ${x}` : '')); };
  console.log('\n=== T2204 제 마을이 싸움에 들면 그 마을 플레이어가 안다 ===');
  const src = fs.readFileSync(path.join(ROOT, 'server', 'villages.js'), 'utf8');
  ok(src.split(B1_FROM).length === 2 && src.split(B2_FROM).length === 2, '글자 — 받는 이 술어 한 곳 · 제 표 한 곳');
  const run = (bait) => { const r = require('child_process').spawnSync(process.execPath, [__filename], { env: Object.assign({}, process.env, { T2204_CHILD: '1', T2204_BAIT: bait }), encoding: 'utf8', timeout: 120000 });
    const m = String(r.stdout || '').trim().split('\n').pop(); try { return JSON.parse(m); } catch (e) { return { err: (String(r.stderr || '') + String(r.stdout || '')).slice(-600) }; } };
  const A = run(''), B1 = run('1'), B2 = run('2');
  const good = (R) => {
    const g = {};
    for (const arm of ['lose', 'win']) {
      const a = R[arm]; if (!a) { g[arm] = {}; continue; }
      const got = (who, from, to) => a.log.filter((l) => l.who === who && l.step >= from && l.step <= to).length;
      g[arm] = {
        one: got('aMem', 1, 1) === 1 && got('dMem', 1, 1) === 0 && got('dGuest', 1, 1) === 0,
        two: got('dMem', 2, 2) === 1 && got('dGuest', 2, 2) === 1 && got('xGuest', 1, 9) === 0 && got('nobody', 1, 9) === 0 && got('dOff', 1, 9) === 0,
        three: got('dMem', 3, 4) === 2 && got('aMem', 4, 4) === 1 && got('aMem', 3, 3) === 0,
        four: !!a.res && a.res.ok,
        five: got('aMem', 6, 6) === 1 && got('dMem', 6, 6) === 0 && !!a.rows && a.rows.ok,
        six: !!a.same && a.same.ok,
      };
    }
    return g;
  };
  const g = good(A);
  for (const arm of ['lose', 'win']) {
    const a = A[arm] || {}, x = g[arm];
    console.log(`  ── 팔 ${arm === 'lose' ? '막는 쪽 짐' : '막는 쪽 이김'} — 받은 줄 ${a.log ? a.log.length : 0}`);
    for (const l of (a.log || [])) console.log(`     [${l.step}] ${l.who}: ${l.text}`);
    ok(x.one, '① 선포 = 치는 마을 가입자만 · 막는 마을은 아직 모름', JSON.stringify((a.log || []).filter((l) => l.step === 1)));
    ok(x.two, '★② 앞에 닿은 날 = 막는 마을 가입자 + 그 땅 안 손님 · 무관 마을 손님 · 땅 밖 손님 · 접속 안 한 가입자 0');
    ok(x.three, '③ 막으러 모임 · 싸움 붙음 = 그 마을에만');
    ok(x.four, '★④ 결판 줄의 수 = 장부 수(죽은 · 끌려간 · 먹을거리)', JSON.stringify(a.res));
    ok(x.five, '⑤ 돌아온 날 = 치는 마을 · 장부 사건 WAR 줄 수 = 같은 수(다음 접속 촌장 말)', JSON.stringify(a.rows));
    ok(x.six, '★⑥ 읽기만 — 알림 함수 앞뒤 전쟁 칸 · 곳간 같음 · 정산 반환 = 감싸지 않은 정산', JSON.stringify(a.same));
  }
  ok(!!A.same && A.same.ok, '★⑦ 같은 날 돌격 — 앞에 닿음 알림이 돌격 알림 앞에 한 번만(손님 판 1 에서 빠졌던 것)', JSON.stringify(A.same));
  ok(!!A.trib && A.trib.ok, '⑨ 조공 — 새 조공 = 바치는 마을만 · 바친 날 = 바치는 · 받는 마을 · 같은 날 다시 보면 0', JSON.stringify(A.trib));
  ok(!A.err, '아이 판 오류 없음', A.err || '');
  { // ⑧ 장부 — WAR 줄은 그 마을 촌장 말 · 소식에만(소문으로 남의 마을에 안 번짐 · 손님 판 1 에서 막는 마을 촌장이 "우리가 농촌19에 싸움을 걸었네"라 함) · noWar 셈(T476 토벌 64칸)은 WAR 0
    const Events = require(path.join(ROOT, 'server', 'events'));
    const ids = [7, 48, 3];
    const L = Events.createLedger({ econV2: require(path.join(ROOT, 'sim', 'economy-sim-v2')), vidOf: (v, i) => ids[i], geo: { vids: () => ids, dist: () => 600 } });
    L.prime({ villages: ids.map(() => ({ npcs: [], storage: {}, treasury: {} })) });
    L.loadRing(7, [{ day: 300, vid: 7, type: 'BUILT', item: 'granary', mag: 1, meta: null }, { day: 365, vid: 7, type: 'WAR', item: 'decl', mag: 1, meta: { o: '농촌19', n: 44 } }]);
    const see = (vid, o) => L.visibleEvents(vid, Object.assign({ n: 64, today: 400 }, o || {})).rows.map((r) => r.ev.type + '@' + r.ev.vid);
    const own = see(7), def = see(48), far = see(3), nw = see(7, { noWar: 1 });
    ok(own.includes('WAR@7') && !def.includes('WAR@7') && !far.includes('WAR@7') && def.includes('BUILT@7') && !nw.includes('WAR@7') && nw.includes('BUILT@7'),
      '★⑧ WAR 줄 = 그 마을에만(막는 마을 · 먼 마을 촌장 말엔 0 · 다른 일 소문은 그대로) · noWar 셈엔 0', JSON.stringify({ own, def, far, nw }));
  }
  const b1 = good(B1), b2 = good(B2);
  ok(!B1.err && !(b1.lose.two && b1.win.two), '미끼 B1 받는 이를 존 모두로(바꾼 자리 villages.js _t2204Who 한 줄) ⇒ ② 빨강', B1.err || '');
  ok(!B2.err && !(b2.lose.six && b2.win.six), '미끼 B2 알림 함수가 전쟁 칸을 씀(바꾼 자리 villages.js _t2204Of 한 줄) ⇒ ⑥ 빨강', B2.err || '');
  console.log(`\n=== T2204: 통과 ${pass} · 실패 ${fail} ===`);
  process.exit(fail ? 1 : 0);
}

// ── 아이: 꾸민 세 마을 위에서 운영과 같은 문(`__t2204`)을 부른다 ─────────────────
if (BAIT) { const prev = Module._extensions['.js']; Module._extensions['.js'] = function (m, f) {
  if (!/[\\/]server[\\/]villages\.js$/.test(f)) return prev(m, f);
  const s = fs.readFileSync(f, 'utf8'); const [a, b] = BAIT === '1' ? [B1_FROM, B1_TO] : [B2_FROM, B2_TO];
  return m._compile(s.replace(a, b), f); }; }
process.env.ENABLE_VILLAGES = '0';
const V = require('../server/villages'), Events = require('../server/events');
const econ = require('../sim/economy-sim');
const out = {};
function mkVil(name, dbId, cx, cy, food) {
  const e = { storage: { food, fish: 0, meat: 0, cooked_food: 0 }, npcs: Array.from({ length: 60 }, (_, i) => ({ id: i })), name };
  const terr = new Set(); for (let x = cx - 5; x <= cx + 5; x++) for (let y = cy - 5; y <= cy + 5; y++) terr.add(x + ',' + y);
  return { name, dbId, ccx: cx, ccy: cy, econ: e, _terrSet: terr };
}
function snap(...xs) { return JSON.stringify(xs, (k, v) => (v instanceof Set ? [...v].length : (k === 'atk' || k === 'def' || k === 'payer' || k === 'payee') ? (v && v.name) : v)); }
for (const arm of ['lose', 'win']) {
  const A = mkVil('광산6', 7, 100, 100, 9000), D = mkVil('농촌9', 38, 200, 100, 8000), X = mkVil('어촌2', 3, 300, 100, 7000);
  const log = []; let step = 0;
  const px = (c) => c * 32 + 16;
  const P = new Map([
    ['aMem', { name: 'aMem', ws: {}, member: { vid: 7, zone: 'hanbando' }, x: px(400), y: px(400) }],   // 치는 마을 가입자(땅 밖에 서 있음)
    ['dMem', { name: 'dMem', ws: {}, member: { vid: 38, zone: 'hanbando' }, x: px(500), y: px(500) }],  // 막는 마을 가입자(땅 밖)
    ['dGuest', { name: 'dGuest', ws: {}, member: null, x: px(201), y: px(99) }],                         // 막는 마을 땅 안 손님
    ['xGuest', { name: 'xGuest', ws: {}, member: { vid: 3, zone: 'hanbando' }, x: px(300), y: px(100) }], // 무관 마을 땅 안 · 그 마을 가입자
    ['nobody', { name: 'nobody', ws: {}, member: null, x: px(600), y: px(600) }],                        // 아무 땅도 아닌 손님
    ['dOff', { name: 'dOff', ws: null, member: { vid: 38, zone: 'hanbando' }, x: px(200), y: px(100) }], // 접속 안 한 막는 마을 가입자
    ['npc', { name: 'npc', isNpc: true, ws: {}, simVillageId: 38, x: px(200), y: px(100) }],
  ]);
  const w = { id: 41, atk: A, def: D, casus: 'territory', force: 44, marchDays: 1, phase: 'march', op: 'march' };
  const atkWin = arm === 'lose';
  const war = { WARS: [], TRIBUTES: [],
    warResolveBattle: (ww, day) => {   // 꾸민 정산 — 진 쪽 곳간에서 먹을거리를 빼고(노획) 포로 명부를 단다
      const L = atkWin ? D : A; L.econ.storage.food -= 349; if (atkWin) A.econ.storage.food += 0;
      ww._capResolve = { side: atkWin ? 'B' : 'A', npcs: [{}, {}, {}, {}], freedN: 7, day };
      return { winner: atkWin ? 'A' : 'B', atkCas: atkWin ? 7 : 19, defCas: atkWin ? 31 : 11, loot: 1 };
    } };
  const H = V.__p3Bind({ zoneId: 'hanbando', villages: [A, D, X], war, deps: { players: P, t2204Tell: (p, text) => log.push({ step, who: p.name, text }) } });
  const T = V.__t2204;
  T.pre();
  step = 1; war.WARS.push(w); const s1 = snap(w, A.econ, D.econ); T.after(); const s1b = snap(w, A.econ, D.econ);
  step = 2; w.op = 'camp'; w._arriveDay = 366; const s2 = snap(w, A.econ, D.econ); T.after(); const s2b = snap(w, A.econ, D.econ);
  step = 3; const s3 = snap(w, A.econ, D.econ); T.muster(w, 40); const s3b = snap(w, A.econ, D.econ);
  step = 4; w.phase = 'battle'; const s4 = snap(w, A.econ, D.econ); T.engage(w, true); const s4b = snap(w, A.econ, D.econ);
  step = 5; const fe0 = econ.totalFoodEquivalent((atkWin ? D : A).econ);
  // 감싸지 않은 정산 반환과 견줌(같은 꾸민 정산을 따로 한 번 — 반환만 본다)
  const bare = { winner: atkWin ? 'A' : 'B', atkCas: atkWin ? 7 : 19, defCas: atkWin ? 31 : 11, loot: 1 };
  const ret = T.wrap(w, 366, { res: {} });
  const early = log.filter((l) => l.step === 5).length;   // 몸 정리 전엔 아직 말 안 함
  //   몸 정리 흉내(`_warEndFight`): 포로 명부를 지우고 · 이긴 몸이 못 실은 곳간 몫 200 을 진 쪽 곳간에 돌려놓음 → 그 뒤 알림(진 쪽이 실제로 잃은 149)
  w._capResolve = null; if (atkWin) D.econ.storage.food += 200;
  T.done(w);
  const fe1 = econ.totalFoodEquivalent((atkWin ? D : A).econ);
  const lines5 = log.filter((l) => l.step === 5);
  const want = { d: atkWin ? 31 : 11, ad: atkWin ? 7 : 19, c: 4, f: Math.round(fe0 - fe1) };
  const dl = lines5.find((l) => l.who === 'dMem'), al = lines5.find((l) => l.who === 'aMem');
  const res = { ok: !!dl && !!al && dl.text.includes(`${want.d}명이 죽었습니다`) && al.text.includes(`${want.ad}명이 죽었습니다`) && dl.text.includes(`${want.c}명`) && (!atkWin || (dl.text.includes(`${want.f}몫`) && al.text.includes(`${want.f}몫`) && want.f === 149)) && early === 0 && lines5.filter((l) => l.who === 'dGuest').length === 1 && lines5.filter((l) => l.who === 'xGuest' || l.who === 'nobody' || l.who === 'dOff').length === 0, want, d: dl && dl.text, a: al && al.text };
  step = 6; w.phase = 'return'; w.op = 'return'; war.WARS.length = 0; const s6 = snap(A.econ, D.econ); T.after(); const s6b = snap(A.econ, D.econ);
  const rows = T.today(), mine = rows.filter((r) => r.vid === 38), aRows = rows.filter((r) => r.vid === 7);
  const lastD = mine[mine.length - 1], lineD = lastD ? Events.briefLine({ type: 'WAR', item: lastD.k, meta: lastD }) : '';
  const rowsOk = !!lastD && lastD.k === (atkWin ? 'loseD' : 'winD') && lastD.d === want.d && lastD.c === want.c && (!atkWin || lastD.f === want.f) && lineD.includes(`${want.d}명이 죽었네`) && mine.some((r) => r.k === 'come') && aRows.some((r) => r.k === 'decl') && !rows.some((r) => r.vid === 3);
  const same = { ok: s1 === s1b && s2 === s2b && s3 === s3b && s4 === s4b && s6 === s6b && JSON.stringify(ret) === JSON.stringify(bare), s1: s1 === s1b, s2: s2 === s2b, s3: s3 === s3b, s4: s4 === s4b, s6: s6 === s6b, ret: JSON.stringify(ret) === JSON.stringify(bare) };
  out[arm] = { log, res, rows: { ok: rowsOk, n: rows.length, lineD, lastD }, same };
  H.state.war = null;
}
{ // ⑦ 같은 날 돌격 — war daily 안에서 닿음(`_arriveDay`) + 돌격 결단(교전 훅)이 함께 오고, 하루 끝 after 는 그 뒤
  const A = mkVil('광산6', 7, 100, 100, 9000), D = mkVil('농촌19', 48, 200, 100, 8000);
  const log = []; const px = (c) => c * 32 + 16;
  const P = new Map([['dGuest', { name: 'dGuest', ws: {}, member: null, x: px(201), y: px(99) }], ['aMem', { name: 'aMem', ws: {}, member: { vid: 7, zone: 'hanbando' }, x: px(400), y: px(400) }]]);
  const w = { id: 77, atk: A, def: D, casus: 'territory', force: 44, marchDays: 1, phase: 'march', op: 'march' };
  const war = { WARS: [w], TRIBUTES: [] };
  V.__p3Bind({ zoneId: 'hanbando', villages: [A, D], war, deps: { players: P, t2204Tell: (p, text) => log.push({ who: p.name, text }) } });
  const T = V.__t2204; T.after();   // 선포
  w.op = 'assault'; w._arriveDay = 366; w.phase = 'battle'; T.engage(w, true); T.after(); T.after();
  const d = log.filter((l) => l.who === 'dGuest').map((l) => l.text);
  out.same = { ok: d.length === 2 && /앞에 와 있습니다/.test(d[0]) && /쳐들어옵니다/.test(d[1]) && log.filter((l) => l.who === 'aMem' && /쳐들어갑니다/.test(l.text) && l.text.includes('농촌19로')).length === 1, d, a: log.filter((l) => l.who === 'aMem').map((l) => l.text) };
}
{ // ⑨ 조공 — 새 조공(바치는 마을만) · 바친 날(next 넘어감 = 바치는 · 받는 마을) · 같은 날 다시 보면 0
  const A = mkVil('광산6', 7, 100, 100, 9000), D = mkVil('농촌19', 48, 200, 100, 8000);
  const log = []; const px = (c) => c * 32 + 16;
  const P = new Map([['aMem', { name: 'aMem', ws: {}, member: { vid: 7, zone: 'hanbando' }, x: px(400), y: px(400) }], ['dMem', { name: 'dMem', ws: {}, member: { vid: 48, zone: 'hanbando' }, x: px(400), y: px(400) }]]);
  const war = { WARS: [], TRIBUTES: [] };
  V.__p3Bind({ zoneId: 'hanbando', villages: [A, D], war, deps: { players: P, t2204Tell: (p, text) => log.push({ who: p.name, text }) } });
  const T = V.__t2204; T.map.clear(); T.after();
  const t = { payer: D, payee: A, until: 2000, next: 456 }; war.TRIBUTES.push(t); T.after(); const n1 = log.length; T.after(); const n2 = log.length;
  t.next = 546; T.after();
  out.trib = { ok: n1 === 1 && log[0].who === 'dMem' && /광산6에 조공을 바치게/.test(log[0].text) && n2 === 1 && log.length === 3 && log.some((l) => l.who === 'dMem' && /조공을 보냈습니다/.test(l.text)) && log.some((l) => l.who === 'aMem' && /농촌19에서 조공이 왔습니다/.test(l.text)), log };
}
console.log(JSON.stringify(out));

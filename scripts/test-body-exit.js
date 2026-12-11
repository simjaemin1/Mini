#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh · 표 없으면 안 돈다)
// === scripts/test-body-exit.js — 사람이 줄 때 몸이 **몸으로** 줄어드는가 (T590) ==========================
//
// ★왜 [지시 T590 · 일관성 캐논 "순간 소멸·추상 금지" · T577 회부 4]
//   종전엔 econ 인구가 줄면 `removeOneNpc` 가 **가장 최근에 선 몸**을 그 자리에서 지웠다(`player_left` · 시체 0).
//   이제 까닭을 보고 ⓐ 그 자리에서 죽거나(누운 몸 · 짐 낙하 · 굶음이면 장부 한 줄) ⓑⓒ 걸어서 나간다(은거지 · 마을 밖).
//   이 하네스는 **운영 함수 그대로**(`villages.__p3Bind` — test-war-world 와 같은 문)를 목 세계 위에서 부른다(사본 0).
//
// ★자명 통과 금지:
//   · 판정 ⑧(순간 소멸 0)은 "동기화 순간에 `player_left` 가 나갔나"를 센다 — 같은 세는 자에 순간 소멸 한 줄을 넣으면 잡는지 ⑨ 에서 먼저 보인다.
//   · 몸 위치는 동기화 앞뒤를 **좌표로** 맞댄다(누운 몸은 그 칸 · 걷는 몸은 한 틱에 걸음 한도 안).
//
// 실행: node scripts/test-body-exit.js
'use strict';
if (process.env.T1457_NO_K_DEATH == null) process.env.T1457_NO_K_DEATH = '0'; if (process.env.T1838_HEALTH_NO_DEL == null) process.env.T1838_HEALTH_NO_DEL = '0';   // ★[T1954] 끈 세계(식이 사람을 지우는 판)를 재는 하네스 — 묶음 ⓓᶠ 켬 기본 뒤에도 끈 세계로
const path = require('path');
const ROOT = path.join(__dirname, '..');
const R = (p) => require(path.join(ROOT, p));

process.env.ENABLE_VILLAGES = process.env.ENABLE_VILLAGES || '0';
process.env.T1373_HOME_CAP = process.env.T1373_HOME_CAP || '0';   // ★[T1373 켬 기본 · 2026-11-18] ⑮ 판(곳간 0 사람 마을)의 "굶는 마을에 출생 0" 전제는 종전 땅 K(slotK)가 세웠다 — 켬 세계는 식량 흐름 K 가 출생을 열어 같은 날 출생 · 빚 죽음이 겹치고 따라가기(T590 · 차 셈)가 그 하나를 못 센다(종전 한계 · 보고 T1373 회부) · 이 하네스는 종전 세계에서 꼬리표를 잰다
process.env.T1198_BIRTH_BODY = process.env.T1198_BIRTH_BODY || '0';   // ★[T1198] 이 하네스는 종전 따라가기(하루 ±2 · 까닭 줄 차례 몸 — T590)를 잰다 · 켬(명부 ↔ 몸 1:1)은 `test-t1198-birth-body`
const econ = R('sim/economy-sim');
const V = R('server/villages');
const Events = R('server/events');

let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const SZ = 32;
const MOVE = 64;            // 목의 걸음 — 운영은 존 `MOVE_SPEED` 를 deps 로 넘긴다(여기선 목 값 · 판정은 "걸음 한도 안"만 본다)
const CORPSE_MS = 300000;   // 목의 누운 시간 — 운영은 존 `CORPSE_DECAY_MS` 를 deps 로 넘긴다

// ── 목 세계 — 마을 하나(회관 (200,200) 칸) · 집 넷 · econ 인구 n ─────────────────────────────
function world(n, opts) {
  const o = opts || {};
  const players = new Map(), npcs = new Set(), bcast = [];
  let pid = 1;
  const drops = [];
  const deps = {
    players, npcs, broadcast: (m) => bcast.push(m),
    spawnNpc: (q) => { const id = 'n' + (pid++); const p = { pid: id, x: q.x, y: q.y, vx: 0, vy: 0, hp: 100, maxHp: 100, isNpc: true, simJob: 'farmer', inventory: {} }; players.set(id, p); npcs.add(id); return p; },
    isTerrainBlockedLocal: () => false,
    moveSpeed: MOVE, corpseMs: CORPSE_MS,
    deathDrop: (p) => { drops.push(p.pid); return 0; },
    setHp: require('./lib-hp-door').makeSetHp((m) => bcast.push(m)),   // ★[T942] 마을 몸 HP 문 = 존의 그 문(존 소스 글자 그대로 · 사본 0)
  };
  const e = o.econ || econ.createVillage({ fertility: 1, water: 1, stone: 1, ore: 1, wood: 1, game: 1, size: 60, arable: 1, initialPop: n, name: '목촌' });   // ★[T1303] `opts.econ` = 진짜 econ 마을(굶는 마을 판)
  const C = { cx: 200, cy: 200 };
  const housesPx = [0, 1, 2, 3].map((i) => ({ x: (C.cx - 6 + i * 4) * SZ + SZ / 2, y: (C.cy + 8) * SZ + SZ / 2 }));
  const vil = { dbId: 1, name: '목촌', ccx: C.cx, ccy: C.cy, econ: e, npcPids: [], housesPx, _maxRPx: 40 * SZ };
  const other = { dbId: 2, name: '이웃', ccx: C.cx + 300, ccy: C.cy, econ: econ.createVillage({ fertility: 1, water: 1, stone: 1, ore: 1, wood: 1, game: 1, size: 60, arable: 1, initialPop: 4, name: '이웃' }), npcPids: [], housesPx: [], _maxRPx: 40 * SZ };
  const W = { day: 400, seed: 7 };
  const H = V.__p3Bind({
    ready: true, zoneId: 'test', deps, villages: [vil, other], byDbId: new Map([[1, vil], [2, other]]), byEcon: new Map([[e, vil], [other.econ, other]]),
    world: W, routeCache: new Map(), _route: null, _distCtx: null, roads: null,
    epoch: 0, dayMs: 30000, lastGameDay: W.day, bodyExits: new Map(), _bxTickAt: 0,
  });
  H.syncVillagePop(vil, Infinity);
  if (o.observe !== false) H.syncVillagePop(vil, 2);   // 첫 관측(기준만 심는다 — 까닭 0)
  return { H, vil, e, players, npcs, bcast, drops, deps };
}
// econ 이 사람 k 명을 인구식으로 잃었다(죽음) — econ 정본이 하는 두 줄 그대로(`_deadTot` · splice) · 기근 여부는 `_dpDebug.hunger`
function econDeaths(e, k, famine) {
  e._dpDebug = Object.assign({}, e._dpDebug || {}, { hunger: famine ? -0.5 : 0.2 });
  for (let i = 0; i < k; i++) { e.npcs.splice(0, 1); e._deadTot = (e._deadTot || 0) + 1; }
}
function econLeave(e, k) { for (let i = 0; i < k; i++) e.npcs.pop(); }   // 도적 전환·이탈 — econ 이 항목만 뺀다(까닭은 noteBodyExit 가 적는다)
const leftAt = (bcast, from) => bcast.slice(from).filter((m) => m && m.type === 'player_left').map((m) => m.pid);
const downAt = (bcast, from) => bcast.slice(from).filter((m) => m && m.type === 'player_down_state' && m.isDown).map((m) => m.pid);
const sumv = (o) => Object.values(o || {}).reduce((a, v) => a + v, 0);
// ★[T703] T681 켬(기본 · `T681_WALLCLOCK` 없음) — 누운 몸 회수 · 걷는 몸 도착은 **econ 날 경계**(`_t681Day`)가 하고, 틱은 보이는 걸음만 장부 일정까지 간다.
//   그래서 하네스 시계를 운영처럼 econ 날에 맞춘다: 시작 = 그날 경계(`econDayToMs`) · 하루 길이마다 날을 넘기고(world.day · lastGameDay) 그 자리에서 `_t681Day`.
//   끔(`=0`)이면 이 시계를 안 쓴다 — 종전 판(벽시계 `now` 만) 한 글자도 그대로.
const T681 = !!V.__p3Bind({}).T681_ON;
function clk(T, t0) { const S = T.H.state; return { t: T681 ? T.H.econDayToMs(S.world.day) + 1 : t0, dayAt: T681 ? T.H.econDayToMs(S.world.day) : 0 }; }
function step(T, c, ms) {   // 틱 하나(ms) — 켬이면 날 경계에서 운영 하루 마감 자리 그대로
  const S = T.H.state; c.t += ms; T.H.tickBodyExits(c.t);
  while (T681 && c.t - c.dayAt >= S.dayMs) { c.dayAt += S.dayMs; S.world.day++; S.lastGameDay++; T.H._t681Day(c.t); }
}

console.log('\n=== T590 — 사람이 줄 때 몸이 몸으로 줄어드는가 ===');

// ── ① 늙어 죽음 — 명부 맨 앞 몸이 그 자리에 눕는다 ─────────────────────────────────────────
let vanishAtSync = 0;
{
  const T = world(10);
  const s0 = T.H.bodyExitStats(), b0 = T.bcast.length;
  const first = T.vil.npcPids[0], P = T.players.get(first), x0 = P.x, y0 = P.y;
  econDeaths(T.e, 1, false);
  T.H.syncVillagePop(T.vil, 2);
  const s1 = T.H.bodyExitStats();
  vanishAtSync += leftAt(T.bcast, b0).length;
  ok(T.vil.npcPids.length === 9 && T.vil.npcPids.indexOf(first) < 0, '① 몸 수가 econ 을 따라 9 — 빠진 몸 = 명부 맨 앞(가장 먼저 선 몸)', `${T.vil.npcPids.length}`);
  ok(T.players.has(first) && P.isDown === true && P.hp === 0 && !T.npcs.has(first), '① ★그 몸은 **사라지지 않고 눕는다**(players 에 남음 · 쓰러진 그림 · hp 0 · AI 끔)');
  ok(P.x === x0 && P.y === y0, '① 그 자리 — 좌표가 한 픽셀도 안 바뀐다', `(${P.x.toFixed(0)},${P.y.toFixed(0)})`);
  ok(downAt(T.bcast, b0).indexOf(first) >= 0 && leftAt(T.bcast, b0).length === 0, '① 방송 = `player_down_state`(쓰러짐의 그 메시지) · `player_left` 0');
  ok(T.drops.indexOf(first) >= 0, '① 짐 낙하 문(플레이어 죽음 캐논 `_deathDrop`)을 그 몸으로 불렀다');
  ok(s1.died.old - s0.died.old === 1 && s1.died.starve === s0.died.starve, '① 까닭 = 늙음·병(기근 날이 아니다)', `old +${s1.died.old - s0.died.old}`);
  ok(P.downedAt === 0, '① 구조 창 0 — 업어 일으킬 수 없다(`tryRescue` 의 창 판정이 막는다)');
  // ③ 누운 시간 — 시신 값이 지나야 거둔다(그 전엔 그대로)
  const b1 = T.bcast.length, c = clk(T, Date.now());
  T.H.tickBodyExits(c.t); step(T, c, CORPSE_MS / 2);
  ok(T.players.has(first) && leftAt(T.bcast, b1).length === 0 && P.x === x0 && P.y === y0, '③ 누운 시간의 절반 — 아직 그 자리에 그대로 있다');
  step(T, c, CORPSE_MS / 2 + 1000);
  ok(!T.players.has(first) && leftAt(T.bcast, b1).indexOf(first) >= 0, '③ 시신 값이 지나면 거둔다(`player_left` 는 이때 한 번)');
}

// ── ② 굶어 죽음 — 기근 날 · 장부 한 줄 ───────────────────────────────────────────────────
{
  const T = world(10);
  T.H._starvedToday();   // 앞 판의 남은 줄 비움
  const s0 = T.H.bodyExitStats(), b0 = T.bcast.length;
  econDeaths(T.e, 2, true);
  T.H.syncVillagePop(T.vil, 2);
  const s1 = T.H.bodyExitStats();
  vanishAtSync += leftAt(T.bcast, b0).length;
  ok(s1.died.starve - s0.died.starve === 2 && downAt(T.bcast, b0).length === 2, '② 기근 날(`_dpDebug.hunger < 0` — `villageFamine` 그 술어) 두 몸이 그 자리에서 죽는다', `starve +${s1.died.starve - s0.died.starve}`);
  const st = T.H._starvedToday();
  ok(st.length === 2 && st.every((r) => r.vid === 1), '② 굶어 죽은 몸마다 장부로 넘기는 줄(구조와 같은 자리) — 에지는 장부가 정한다', `${st.length}줄`);
  // 장부 — 같은 계절 둘째 몸은 안 적는다 · 다음 계절 첫 몸은 적는다
  const L = Events.createLedger({});
  const Wd = { day: 400, villages: [] };
  const a = L.scanDay(Wd, 400, { starved: st }).filter((ev) => ev.type === 'STARVED');
  const b = L.scanDay(Wd, 401, { starved: [{ vid: 1 }] }).filter((ev) => ev.type === 'STARVED');
  const c = L.scanDay(Wd, 500, { starved: [{ vid: 1 }] }).filter((ev) => ev.type === 'STARVED');
  ok(a.length === 1 && a[0].mag === 1 && a[0].item === null, '② ★장부 — 그 계절 첫 몸 하나만 `STARVED`(mag 1 · 일 유형)', `${a.length}건`);
  ok(b.length === 0 && c.length === 1, '② 같은 계절 다음 날은 0 · 다음 계절 첫 몸은 1', `${b.length} · ${c.length}`);
  ok(Events.DEED_TYPES.includes('STARVED') && !Events.DEED_FOREIGN.includes('STARVED') && Events.briefLine(a[0] || { type: 'STARVED' }).length > 0,
    '② 일 유형(연표) · 이웃에 회자되지 않는다(구조처럼 — 마을이 죽어 가는 일은 `POP_COLLAPSE` 가 나른다) · 문장이 있다');
}

// ── ④ 도적 전환 — 명부 맨 뒤 몸들이 은거지까지 걷는다(하루 상한 2) ─────────────────────────
{
  const T = world(10);
  const s0 = T.H.bodyExitStats(), b0 = T.bcast.length;
  const camp = { cx: 260, cy: 200 };   // 회관 동쪽 60칸
  const tail = T.vil.npcPids.slice(-3).reverse();
  T.H.noteBodyExit(T.vil, 'bandit', 3, camp);
  econLeave(T.e, 3);
  T.H.syncVillagePop(T.vil, 2);
  vanishAtSync += leftAt(T.bcast, b0).length;
  const s1 = T.H.bodyExitStats();
  const w1 = tail.slice(0, 2).map((id) => T.players.get(id));
  ok(T.vil.npcPids.length === 8 && s1.walk.bandit - s0.walk.bandit === 2, '④ 하루 상한 2 — 두 몸이 먼저 나선다(명부 맨 뒤 = 종전 그 몸)', `${T.vil.npcPids.length}`);
  ok(w1.every((p) => p && p.simCaravan === true && !T.npcs.has(p.pid) && !p.isDown), '④ 걷는 몸 — 존 이동 루프 밖(`simCaravan` 단일 작성자 · 캐러밴 몸 문법) · 서 있다');
  T.H.syncVillagePop(T.vil, 2);
  vanishAtSync += leftAt(T.bcast, b0).length;
  const s2 = T.H.bodyExitStats();
  ok(T.vil.npcPids.length === 7 && s2.walk.bandit - s0.walk.bandit === 3, '④ 다음 날 셋째 몸 — 까닭 줄이 남아 있었다', `${T.vil.npcPids.length}`);
  // 걸음 — 한 틱 이동 ≤ 걸음 한도 · 은거지에 다가간다 · 닿으면 거둔다
  const cx = camp.cx * SZ + SZ / 2, cy = camp.cy * SZ + SZ / 2;
  const P = T.players.get(tail[0]);
  const c = clk(T, 5000); T.H.tickBodyExits(c.t);
  let d0 = Math.hypot(P.x - cx, P.y - cy), maxStep = 0, mono = true, ticks = 0;
  while (T.players.has(tail[0]) && ticks < 20000) {
    const px = P.x, py = P.y; step(T, c, 100); ticks++;
    if (!T.players.has(tail[0])) break;
    maxStep = Math.max(maxStep, Math.hypot(P.x - px, P.y - py));
    const d = Math.hypot(P.x - cx, P.y - cy); if (d > d0 + 1e-6) mono = false; d0 = d;
  }
  ok(maxStep <= MOVE * 0.1 + 1e-6 && maxStep > 0, '④ ★한 틱(100ms) 걸음 ≤ 걸음 한도(순간이동 0)', `최대 ${maxStep.toFixed(2)}px`);
  ok(mono, '④ 은거지에 줄곧 다가간다');
  ok(!T.players.has(tail[0]) && Math.hypot(P.x - cx, P.y - cy) < 1, '④ 은거지에 닿은 뒤에 거둔다(단 안으로 — 캐러밴 완주 회수 그 문법)', `${ticks}틱`);
}

// ── ⑤ 상쇄 — 같은 날 출생이 떠난 몫을 메우면 몸은 그대로 · 까닭은 버린다 ──────────────────
{
  const T = world(10);
  const s0 = T.H.bodyExitStats(), n0 = T.vil.npcPids.length;
  T.H.noteBodyExit(T.vil, 'desert', 1, { cx: 230, cy: 230 });
  econLeave(T.e, 1);
  T.e.npcs.push(econ.createNPC({ job: 'farmer' }));
  T.H.syncVillagePop(T.vil, 2);
  const s1 = T.H.bodyExitStats();
  ok(T.vil.npcPids.length === n0 && sumv(s1.walk) === sumv(s0.walk) && sumv(s1.died) === sumv(s0.died), '⑤ 몸 수 그대로 — 아무도 안 눕고 안 떠난다');
  ok((T.vil._bxQ || []).length === 0 && s1.trimmed - s0.trimmed === 1, '⑤ 상쇄된 까닭은 버린다(내일 다른 몸에 붙지 않게)', `trimmed +${s1.trimmed - s0.trimmed}`);
}

// ── ⑥ 출정 병사는 건너뛴다 — 죽는 몸 = 출정 아닌 가장 먼저 선 몸 ───────────────────────────
{
  const T = world(8);
  const [a, b] = T.vil.npcPids;
  T.players.get(a)._muster = true;
  econDeaths(T.e, 1, false);
  T.H.syncVillagePop(T.vil, 2);
  ok(T.players.get(a).isDown !== true && T.players.get(b).isDown === true && T.vil.npcPids.indexOf(a) >= 0, '⑥ 출정 몸(`_muster`)은 그대로 · 그다음 몸이 눕는다(종전 보호 그대로)');
}

// ── ⑦ 까닭 모름 — 마을 밖으로 걸어 나간다(그 밖) ─────────────────────────────────────────
{
  const T = world(8);
  const s0 = T.H.bodyExitStats(), b0 = T.bcast.length;
  const last = T.vil.npcPids[T.vil.npcPids.length - 1];
  econLeave(T.e, 1);   // 까닭 줄 없이 econ 만 줄었다(호위 전사 · 전쟁 표본 밖 · 포로 …)
  T.H.syncVillagePop(T.vil, 2);
  vanishAtSync += leftAt(T.bcast, b0).length;
  const s1 = T.H.bodyExitStats();
  ok(s1.other.unknown - s0.other.unknown === 1 && T.players.has(last), '⑦ 까닭 모름 = 그 밖 — 몸은 남아 걷는다');
  const P = T.players.get(last), cx = T.vil.ccx * SZ + SZ / 2, cy = T.vil.ccy * SZ + SZ / 2;
  const c = clk(T, 9000); let n = 0; T.H.tickBodyExits(c.t);
  let far = 0;
  while (T.players.has(last) && n < 20000) { far = Math.hypot(P.x - cx, P.y - cy); step(T, c, 100); n++; }
  ok(!T.players.has(last) && far >= T.vil._maxRPx - MOVE * 0.1 - 1, '⑦ 마을 가장자리(`_maxRPx`) 너머까지 걸은 뒤에 거둔다', `${far.toFixed(0)}px / ${T.vil._maxRPx}px`);
}

// ── ⑧ 순간 소멸 0 — 위 모든 판에서 동기화 순간의 `player_left` ─────────────────────────────
ok(vanishAtSync === 0, '⑧ ★★순간 소멸 0 — 몸 수가 줄어든 그 순간에 사라진 몸이 없다(① ② ④ ⑦ 의 동기화 전부)', `${vanishAtSync}`);
// ── ⑨ 자명 통과 금지 — 같은 세는 자에 종전 한 줄(`player_left` 즉시)을 넣으면 잡는다 ──────────────
{
  const bc = [{ type: 'player_down_state', pid: 'x', isDown: true }, { type: 'player_left', pid: 'y' }];
  ok(leftAt(bc, 0).length === 1, '⑨ 대조 — 동기화 순간에 `player_left` 가 한 줄 끼면 ⑧ 의 자가 1 을 센다(잡을 수 있는 검사다)');
}
// ── ⑩ 늘 때는 무변 — 출생 몸은 종전처럼 집 자리에서 선다 ───────────────────────────────────
{
  const T = world(6, { observe: false });
  const n0 = T.vil.npcPids.length;
  T.e.npcs.push(econ.createNPC({ job: 'farmer' }));
  T.H.syncVillagePop(T.vil, 2);
  const p = T.players.get(T.vil.npcPids[T.vil.npcPids.length - 1]);
  const nearHouse = T.vil.housesPx.some((h) => Math.hypot(p.x - h.x, p.y - h.y) < 4 * SZ);
  ok(T.vil.npcPids.length === n0 + 1 && nearHouse && !p.simCaravan, '⑩ 출생 = 집 자리 둘레에 선다(`spawnOneNpc` 무변 · 표 ⓒ)');
}

// ══ ★★[T1303 · T1263 회부 2] 몸 꼬리표 = econ 이 그 죽음에 붙인 까닭 ═════════════════════════════════════════
//   econ 까닭 칸: 굶음 = `_fdDeadTot`(T1074 식량 빚 · T1197 몸 게이지 — econ 이 `_deadTot` 와 한 줄에서 센다) · 늙음 = `_natDeadTot`(T1206 나이 생명표) ·
//   나머지(인구식 음수 고리)만 기근 날 술어(②). 빚 판(켬 기본)은 옛 굶주림 항을 걷어 `_dpDebug.hunger` 가 늘 0 — 기근 표시가 안 선다(⑮ 가 진짜 econ 으로 보인다).
//   맞대는 자 = `lib-t1303-why`(까닭 줄을 엿보는 장부 · 관찰기 t1303 과 같은 자). 미끼: 종전 한 줄(그날 증분 전부를 기근 날이면 굶음 · 아니면 늙음)로 되돌리면 ⑪ ⑬ ⑮ 가 빨강.
const WHY = require('./lib-t1303-why');
function econFd(e, k, hunger) {   // econ 식량 빚 죽음 — econ 정본(T1074 ④ · `t1197Kill`)이 하는 셈 줄 그대로
  e._dpDebug = Object.assign({}, e._dpDebug || {}, { hunger });
  for (let i = 0; i < k; i++) { e.npcs.splice(0, 1); e._deadTot = (e._deadTot || 0) + 1; e._fdDeadTot = (e._fdDeadTot || 0) + 1; }
}
function econNat(e, k, hunger) {   // econ 자연사 — econ 정본(T1206 `t1206Day`)의 셈 줄 그대로
  e._dpDebug = Object.assign({}, e._dpDebug || {}, { hunger });
  for (let i = 0; i < k; i++) { e.npcs.splice(0, 1); e._deadTot = (e._deadTot || 0) + 1; e._natDeadTot = (e._natDeadTot || 0) + 1; }
}
// ── ⑪ 식량 빚 죽음 · 기근 표시 없는 날(빚 판의 늘 그 꼴 — hunger 0) → 굶음 ───────────────────────────────
{
  const T = world(10);
  T.H._starvedToday();
  const L = WHY.tally(T.vil, true);
  const s0 = T.H.bodyExitStats();
  econFd(T.e, 2, 0);
  T.H.syncVillagePop(T.vil, 2);
  const s1 = T.H.bodyExitStats(), st = T.H._starvedToday(), S = WHY.sumTally([L]);
  ok(s1.died.starve - s0.died.starve === 2 && s1.died.old === s0.died.old, '⑪ ★econ 식량 빚 죽음 2 · 기근 표시 없는 날 — 몸 꼬리표 굶음 2 · 늙음 0', `starve +${s1.died.starve - s0.died.starve} · old +${s1.died.old - s0.died.old}`);
  ok(st.length === 2, '⑪ 굶어 죽은 몸마다 장부 줄(`STARVED` 의 재료)', `${st.length}줄`);
  ok(S.noted.starve === 2 && S.econ.starve === 2 && S.miss === 0 && S.pct === 100, '⑪ 맞대는 자 — 적힌 굶음 = econ 굶음 · 일치 100%', JSON.stringify({ noted: S.noted, econ: S.econ, pct: S.pct }));
}
// ── ⑫ 나이 죽음 · 기근 날 → 늙음(기근 날이어도 econ 은 나이로 뺐다) ────────────────────────────────────
{
  const T = world(10);
  const L = WHY.tally(T.vil, false);
  const s0 = T.H.bodyExitStats();
  econNat(T.e, 1, -0.5);
  T.H.syncVillagePop(T.vil, 2);
  const s1 = T.H.bodyExitStats(), S = WHY.sumTally([L]);
  ok(s1.died.old - s0.died.old === 1 && s1.died.starve === s0.died.starve, '⑫ econ 자연사(`_natDeadTot`) · 기근 날 — 몸 꼬리표 늙음(기근 날 술어가 덮지 않는다)', `old +${s1.died.old - s0.died.old} · starve +${s1.died.starve - s0.died.starve}`);
  ok(S.pct === 100 && S.econ.old === 1, '⑫ 맞대는 자 — 일치 100%', JSON.stringify({ noted: S.noted, econ: S.econ }));
}
// ── ⑬ 섞임 — 같은 날 빚 2 · 나이 1 · 인구식 고리 1(기근 표시 없음) → 굶음 2 · 늙음 2 ────────────────────
{
  const T = world(12);
  const L = WHY.tally(T.vil, true);
  const s0 = T.H.bodyExitStats();
  econFd(T.e, 2, 0); econNat(T.e, 1, 0); econDeaths(T.e, 1, false);
  T.H.syncVillagePop(T.vil, Infinity);
  const s1 = T.H.bodyExitStats(), S = WHY.sumTally([L]);
  ok(s1.died.starve - s0.died.starve === 2 && s1.died.old - s0.died.old === 2 && T.vil.npcPids.length === 8, '⑬ ★섞인 날 — 굶음 2 · 늙음 2(빚 · 나이 · 고리 각자 제 까닭) · 몸 8', `starve +${s1.died.starve - s0.died.starve} · old +${s1.died.old - s0.died.old} · 몸 ${T.vil.npcPids.length}`);
  ok(S.agree === 4 && S.miss === 0, '⑬ 맞대는 자 — 넷 다 맞음', JSON.stringify({ agree: S.agree, miss: S.miss }));
}
// ── ⑭ 하루 상한 너머 — 남은 까닭이 다음 날로 넘어가도 꼬리표가 섞이지 않는다(굶음 3 · 상한 2) ─────────────
{
  const T = world(10);
  const s0 = T.H.bodyExitStats();
  econFd(T.e, 3, 0);
  T.H.syncVillagePop(T.vil, 2);
  const s1 = T.H.bodyExitStats();
  T.H.syncVillagePop(T.vil, 2);   // 다음 동기 — econ 증분 0 · 줄에 남은 굶음 1
  const s2 = T.H.bodyExitStats();
  ok(s1.died.starve - s0.died.starve === 2 && s2.died.starve - s0.died.starve === 3 && s2.died.old === s0.died.old, '⑭ 상한 2 · 다음 날 셋째 — 셋 다 굶음(다음 날 증분 0 이 늙음으로 덮지 않는다)', `${s1.died.starve - s0.died.starve} → ${s2.died.starve - s0.died.starve}`);
}
// ── ⑮ 진짜 econ — 곳간 0 사람 마을(보호막 없음)을 econ 하루로 돌린다: econ 식량 빚 죽음이 기근 표시 없이 난다 · 몸 꼬리표 = 굶음 ──────
{
  const ev = econ.createVillage({ name: '빚마을', initialPop: 20, fertility: 0.0, arable: 0, game: 0, wood: 0.5, stone: 0.3, ore: 0 });
  ev.founder = 'p1';   // 사람 마을 — 보호막 없음(test-t1074 ⑦ 그 꼴)
  const zero = () => { for (const k of Object.keys(ev.storage)) { const before = ev.storage[k]; ev.storage[k] = 0; if (econ.totalFoodEquivalent(ev) === econ.totalFoodEquivalent(Object.assign({}, ev, { storage: Object.assign({}, ev.storage, { [k]: before }) }))) ev.storage[k] = before; } };
  const T = world(20, { econ: ev });
  const L = WHY.tally(T.vil, !!econ.T1074_FOOD_DEBT);
  const s0 = T.H.bodyExitStats(); let famineFd = 0, fd0 = ev._fdDeadTot || 0, noFamFdDays = 0;
  for (let d = 400; d < 440; d++) {
    zero();
    const f0 = ev._fdDeadTot || 0;
    econ.tickVillage(ev, d);
    if ((ev._fdDeadTot || 0) > f0) { if (WHY.famineOf(ev)) famineFd++; else noFamFdDays++; }
    T.H.syncVillagePop(T.vil, Infinity);
  }
  const s1 = T.H.bodyExitStats(), S = WHY.sumTally([L]), fd = (ev._fdDeadTot || 0) - fd0;
  ok(econ.T1074_FOOD_DEBT === true && fd >= 3 && noFamFdDays >= 3 && famineFd === 0, '⑮ 진짜 econ(빚 판 · 켬 기본) — 40날에 식량 빚 죽음이 나고 그 날들에 기근 표시(`_dpDebug.hunger < 0`)는 한 번도 안 선다', `빚 죽음 ${fd} · 표시 없는 날 ${noFamFdDays} · 표시 선 날 ${famineFd}`);
  ok(S.noted.starve === fd && S.econ.starve === fd && S.miss === 0 && S.pct === 100, '⑮ ★적힌 굶음 = econ 식량 빚 죽음 · 일치 100%', JSON.stringify({ noted: S.noted, econ: S.econ, miss: S.miss, pct: S.pct }));
  ok(s1.died.starve - s0.died.starve === fd, '⑮ ★몸이 받은 꼬리표 — 굶음 = econ 식량 빚 죽음(하루 상한 없음 판)', `몸 굶음 +${s1.died.starve - s0.died.starve} · 늙음 +${s1.died.old - s0.died.old} · econ 빚 ${fd} · 자연사 ${S.econ.nat} · 고리 ${S.econ.rest}`);
}
// ── ⑯ 자명 통과 금지 — 맞대는 자에 종전 꼬리표(빚 죽음을 늙음으로)를 넣으면 어긋남을 센다 ───────────────────────
{
  const fake = { econ: { _deadTot: 0, _fdDeadTot: 0, _natDeadTot: 0 } };
  const L = WHY.tally(fake, true);
  fake.econ._deadTot = 3; fake.econ._fdDeadTot = 3;
  fake._bxQ.push({ k: 'old', n: 3 });
  const S = WHY.sumTally([L]);
  ok(S.miss === 3 && S.missBy.starveAsOld === 3 && S.pct === 0, '⑯ 대조 — 빚 죽음 3 을 늙음으로 적으면 자가 어긋남 3 · 일치 0% 를 낸다(잡을 수 있는 자다)', JSON.stringify({ miss: S.miss, pct: S.pct }));
}

// ══ ★★[T1307 · T1303 회부 1] 전사 꼬리표 = econ 이 전쟁으로 뺀 사람 ═════════════════════════════════════════
//   econ 전사 칸 = `_warDeadTot`(war-core `_warRemoveNpc` 한 자리가 센다 · `_deadTot` 밖). 몸 쪽 두 길:
//     ⓐ 전장 표본 몸 — `_warDespawnPid` 가 거둔 몸 → `died.war`(그 자리에서 거둠 · 몸 길 무변)
//     ⓑ 표본 밖 — 집의 몸이 빈 줄 자리(종전 `unknown` 이 서던 자리)에서 `war` 로 마을 밖으로 걷는다(`other.war` · 몸 고르기 · 걸음 = 종전 `unknown` 그대로)
//   미끼: `_bxTake` 의 빈 줄 자리를 종전 글자(`return { k: 'unknown' }`)로 되돌리면 ⑰ ⑲ ⑳ 이 빨강 · `_warDespawnPid` 의 세기를 빼면 ⑱ 이 빨강.
const WarCore = R('sim/war-core');
function warDeaths(e, k) {   // 표본 밖 econ 전사 — war-core `_warRemoveNpc` 의 셈 줄 그대로(⑰ 은 진짜 war-core 로)
  for (let i = 0; i < k; i++) { e.npcs.splice(e.npcs.length - 1, 1); e._warDeadTot = (e._warDeadTot || 0) + 1; }
}
// ── ⑰ 진짜 war-core — 교전 뒤 항복(`_opDoSurrender` → `_warRemoveNpc`)으로 수비 마을 사람 3 이 죽는다 → 집의 몸 3 = 전사(걸어 나감 · unknown 0) ─────
{
  const T = world(10);
  const wid = 7, dead = T.e.npcs.slice(0, 3);
  dead.forEach((n, i) => { n._warDraft = wid; n._warPid = 'w' + i; });
  const atk = T.H.state.villages[1];
  const war = WarCore.createWar({ villages: T.H.state.villages, world: {}, seed: 7, surrenderDeaths: () => ({ A: [], B: ['w0', 'w1', 'w2'] }) });
  const s0 = T.H.bodyExitStats(), b0 = T.bcast.length, dead0 = T.e._deadTot || 0, n0 = T.e.npcs.length;
  const back = T.vil.npcPids.slice(-2);
  war._opDoSurrender(atk, T.vil, 400, { id: wid, atk, def: T.vil });
  ok(T.e.npcs.length === n0 - 3 && (T.e._warDeadTot | 0) === 3 && (T.e._deadTot || 0) === dead0, '⑰ 진짜 war-core — 항복 전사 3 · econ 전사 칸 `_warDeadTot` 3 · `_deadTot` 그대로(전사는 그 밖)', `npcs ${n0} → ${T.e.npcs.length} · war ${T.e._warDeadTot} · dead ${T.e._deadTot || 0}`);
  T.H.syncVillagePop(T.vil, 2);
  const s1 = T.H.bodyExitStats();
  T.H.syncVillagePop(T.vil, 2);   // 하루 상한 2 — 셋째는 다음 날
  const s2 = T.H.bodyExitStats();
  vanishAtSync += leftAt(T.bcast, b0).length;
  ok(s1.other.war - s0.other.war === 2 && s2.other.war - s0.other.war === 3 && s2.other.unknown === s0.other.unknown, '⑰ ★몸 꼬리표 = 전사 3(상한 2 · 다음 날 1) · `unknown` 0', `war +${s1.other.war - s0.other.war} → +${s2.other.war - s0.other.war} · unknown +${s2.other.unknown - s0.other.unknown}`);
  ok(T.vil.npcPids.length === 7 && back.every((pid) => T.players.has(pid) && T.H.state.bodyExits.get(pid) && T.H.state.bodyExits.get(pid).k === 'war' && T.H.state.bodyExits.get(pid).cat === 'other'), '⑰ 몸 길 = 종전 `unknown` 그 길 — 명부 맨 뒤 몸이 남아서 걷는다(기록 k = war · 갈래 그 밖)', `${T.vil.npcPids.length}`);
}
// ── ⑱ 전장 표본 몸 — `_warDespawnPid` 가 거둔 몸 2 + 표본 밖 1 → died.war 2 · other.war 1 · 몸 더 안 줄인다 ─────
{
  const T = world(10);
  const s0 = T.H.bodyExitStats();
  const f = T.vil.npcPids.slice(2, 4);
  for (const pid of f) T.H._warDespawnPid(pid);
  warDeaths(T.e, 3);
  const n1 = T.vil.npcPids.length;
  T.H.syncVillagePop(T.vil, Infinity);
  const s1 = T.H.bodyExitStats();
  ok(s1.died.war - s0.died.war === 2 && s1.other.war - s0.other.war === 1 && s1.other.unknown === s0.other.unknown, '⑱ ★전장에서 거둔 표본 몸 2 = 전사(died.war) · 표본 밖 1 = 전사(other.war) · unknown 0', JSON.stringify({ died: s1.died.war - s0.died.war, other: s1.other.war - s0.other.war, unknown: s1.other.unknown - s0.other.unknown }));
  ok(n1 === 8 && T.vil.npcPids.length === 7 && T.vil.npcPids.length === T.e.npcs.length, '⑱ 몸 수 = econ 수(표본 2 는 전장에서 이미 빠졌다 — 집의 몸은 1 만 나간다)', `${n1} → ${T.vil.npcPids.length} · econ ${T.e.npcs.length}`);
}
// ── ⑲ 버림 — 같은 날 출생이 전사 몫을 메우면 몸은 그대로 · 전사 몫은 버린다(다음 날 까닭 없는 감소는 unknown 그대로) ─────
{
  const T = world(8);
  const s0 = T.H.bodyExitStats();
  warDeaths(T.e, 1); T.e.npcs.push(econ.createNPC({ job: 'farmer' }));
  T.H.syncVillagePop(T.vil, 2);
  econLeave(T.e, 1);
  T.H.syncVillagePop(T.vil, 2);
  const s1 = T.H.bodyExitStats();
  ok(s1.other.war === s0.other.war && s1.other.unknown - s0.other.unknown === 1 && s1.trimmed - s0.trimmed === 1, '⑲ 출생 상쇄 — 전사 몫 1 은 버리고(trimmed +1) 다음 날 까닭 없는 감소는 unknown(전사가 덮지 않는다)', JSON.stringify({ war: s1.other.war - s0.other.war, unknown: s1.other.unknown - s0.other.unknown, trimmed: s1.trimmed - s0.trimmed }));
}
// ── ⑳ 차례 — 같은 날 굶음 1 · 전사 2 → 굶음 몸(맨 앞 · 눕는다) 먼저 · 전사 몸(맨 뒤 · 걷는다) — 종전 차례(줄 머리 → 빈 줄 자리) 그대로 ─────
{
  const T = world(10);
  const s0 = T.H.bodyExitStats();
  const first = T.vil.npcPids[0], last = T.vil.npcPids[T.vil.npcPids.length - 1];
  econFd(T.e, 1, 0); warDeaths(T.e, 2);
  T.H.syncVillagePop(T.vil, Infinity);
  const s1 = T.H.bodyExitStats();
  ok(s1.died.starve - s0.died.starve === 1 && s1.other.war - s0.other.war === 2 && T.players.get(first).isDown === true && T.H.state.bodyExits.get(last).k === 'war', '⑳ 굶음 1(맨 앞 몸 · 눕는다) · 전사 2(맨 뒤 몸 · 걷는다)', JSON.stringify({ starve: s1.died.starve - s0.died.starve, war: s1.other.war - s0.other.war }));
}
// ── ㉑ econ 이 전사로 안 뺀 표본 몸 — 전장에서 3 을 거뒀는데 econ 전사 칸은 1(나머지 둘은 포로 등) → died.war 1 · 꼬리표 없는 몫 warFieldX 2 ─────
{
  const T = world(10);
  const s0 = T.H.bodyExitStats();
  for (const pid of T.vil.npcPids.slice(1, 4)) T.H._warDespawnPid(pid);
  warDeaths(T.e, 1); econLeave(T.e, 2);
  T.H.syncVillagePop(T.vil, Infinity);
  const s1 = T.H.bodyExitStats();
  ok(s1.died.war - s0.died.war === 1 && s1.warFieldX - s0.warFieldX === 2 && s1.other.war === s0.other.war && T.vil.npcPids.length === T.e.npcs.length, '㉑ 표본 몸 3 · econ 전사 1 → 전사 꼬리표 1(econ 까닭까지만) · 넘친 2 = warFieldX(꼬리표 없음) · 몸 수 = econ', JSON.stringify({ war: s1.died.war - s0.died.war, x: s1.warFieldX - s0.warFieldX, n: T.vil.npcPids.length, e: T.e.npcs.length }));
}
ok(vanishAtSync === 0, '⑧′ 순간 소멸 0 — 전사 판(⑰)의 동기화에도 사라진 몸이 없다', `${vanishAtSync}`);

console.log(`\n=== ${pass + fail}건 중 PASS ${pass} · FAIL ${fail} ===\n`);
process.exit(fail ? 1 : 0);

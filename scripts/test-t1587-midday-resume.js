#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh · 표 없으면 안 돈다)
// @bait 2   ← [T1587] 미끼 판정 줄 수(파일 안 · `test-harness-lint` ⑲b 가 센다)
// === scripts/test-t1587-midday-resume.js — 하루 중 아무 때나 껐다 켜도 같은 세계: 도착 지점 표 · 상한 넘는 저장 몸(T1587) ==========================
//
// ★왜 [지시 T1587] 서버를 하루 중 아무 때나 껐다 켜면(종료 저장 `t728Shutdown` → 되살림) 안 끈 세계와 칸이 갈렸다. 고친 것 둘:
//   ⓐ `server/onboarding.js` 도착 지점(`_arrCache`)을 DB 표 `onboarding_arrival` 에 적고 부팅은 적힌 것을 먼저 쓴다(`_arrGet` — 막힌 칸이면 그 마을만 다시 굽는다).
//      전엔 부팅마다 그날 영토로 다시 구워 60날 쉼터 자리가 7마을에서 갈렸다.
//   ⓑ `server/villages.js` `_t1382PreSpawn` — 저장 몸은 상한(`VILLAGE_NPC_CAP`)을 넘어도 되살리고, 다 되살린 마을(`_t1587Kept`)은 부팅 Stage 2 의
//      `syncVillagePop(vil, …)` 에 `maxDelta` 0 을 준다(다음 날부터 하루 `POP_SYNC_PER_DAY` 씩만 목표를 따라간다). 전엔 부팅 순간 몸이 사라졌다.
// ★이 판은 **빠른 물음**(초 단위 · 존 0 · 포트 0)이다. 두 해 판 66날 끊기 확인은 `계측/T1587_2026-12-03/verify/결과.md`(5분 넘는 판 — CI core 밖).
// ★운영 그 문: ⓐ `onboarding.init` · `_arrGet` · `_arrPut` 를 그대로 부른다(굽는 입력만 하네스가 꾸민 작은 세계 — 평지 · 물 한 줄 · 영토 테두리 `b`).
//   ⓑ `_t1382PreSpawn` 은 export 가 없다 → 이 하네스가 villages.js 를 싣는 순간 **끝에 문 하나만 붙여**(제품 파일 무수정) 운영 글자 그대로 부른다:
//      부팅 Stage 2 의 그 조각(`_t1382PreSpawn()` 호출 줄 ~ `npcTotal += …` 루프 끝)을 **소스에서 잘라 그대로** 돌린다 — 하네스가 부팅 순서를 다시 적지 않는다.
// 물음:
//   ⓐ① 굽자 표에 마을마다 한 줄 선다 · 처음엔 적힌 것 0 · 새로 구움 N
//   ⓐ② 모듈을 새로 싣고 **영토를 바꾼 채** 다시 init → 도착 지점이 처음 구운 값과 같다(적힌 N · 새로 구움 0) · [전제] 영토만 바꾼 새 DB 는 달리 굽는다(자명 통과 금지)
//   ⓐ③ 적힌 칸이 막힌 지형이면 그 마을만 다시 굽는다(stale 1 · 나머지 N-1 은 적힌 값 그대로 · 다시 구운 칸은 안 막힘)
//   ⓐ④ 표 없는 옛 DB(`onboarding` 표만 있는 DB)로 init 해도 죽지 않고 굽고 적는다
//   ⓑ① 되살린 직후 그 마을 몸 수 = 저장 몸 수(상한 1 보다 많아도) · pid 차례 같다 · 끊는 자리 둘(일찍 · 늦게)
//   ⓑ② 다음 날 동기(`syncVillagePop(vil, POP_SYNC_PER_DAY)` = 2) 뒤 몸 수가 하루 2만 줄었고, 안 끈 세계의 같은 날 pid 차례와 같다 · 이틀째도
//   ⓑ③ 저장 몸이 일부만 선 마을(`_t1587Kept` 밖)은 종전 길 — 부팅 동기가 목표(상한)까지 한 번에 맞춘다(미끼가 이 줄까지 죽이지 않게)
// 미끼(이 파일 안 · 바꾼 자리 꼭 1곳 · 빨강 줄 단언): ① `_arrGet` 이 적힌 것을 안 보는 사본 → ⓐ 빨강 · ⓑ 초록 ② 부팅 동기가 `_t1587Kept` 를 무시하고 `Infinity` 를 주는 사본 → ⓑ 빨강 · ⓐ 초록
// 날짜 · 벽시계 · 난수 박지 않음(결정론). 실행: node scripts/test-t1587-midday-resume.js   (약 몇 초)
'use strict';
const path = require('path');
const ROOT = path.join(__dirname, '..');
const { DatabaseSync } = require('node:sqlite');
const T0 = Date.now();   // 걸린 초 표시용 — 판정에 안 쓴다
const SV = path.join(ROOT, 'server');
const ONB = path.join(SV, 'onboarding.js'), VIL = path.join(SV, 'villages.js');

// ── 미끼 자리(각각 꼭 한 번 나와야 한다 — 센다) ───────────────────────────────────────────────
const BAITS = {
  noSaved: { f: ONB, at: ["if (_arrSaved && _arrSaved.has(k)) {", "if (false && _arrSaved && _arrSaved.has(k)) {   /* 미끼 — 적힌 것을 안 본다 */"] },
  keptIgnored: { f: VIL, at: ["syncVillagePop(vil, _t1587Kept.has(vil) ? 0 : Infinity);", "syncVillagePop(vil, Infinity);   /* 미끼 — 저장 몸 마을도 목표까지 한 번에 */"] },
};
// villages.js 끝에 붙일 문(제품 무수정 — 싣는 글자에만): Stage 2 조각을 소스에서 그대로 잘라 함수로 만든다
const S2_BEG = 'if (T1340_EXACT && !_warSnapPending) { try { _t1382PreSpawn(); }';
const S2_END = 'npcTotal += vil.npcPids.length;\n    }\n';
let ACTIVE = null;   // 지금 실을 때 쓸 미끼 이름
const sites = { n: 0, err: null };   // 미끼로 바꾼 자리 수(싣는 한 번마다 센다)
const Module = require('module'), _c = Module.prototype._compile;
Module.prototype._compile = function (content, filename) {
  if (filename === VIL) {
    if (ACTIVE === 'keptIgnored') { const b = BAITS.keptIgnored, n = content.split(b.at[0]).length - 1; sites.n += n; if (n !== 1) sites.err = '미끼 자리 ' + n + '번'; content = content.replace(b.at[0], b.at[1]); }
    const i = content.indexOf(S2_BEG), j = content.indexOf(S2_END, i);
    if (i < 0 || j < 0 || content.indexOf(S2_BEG, i + 1) >= 0) { sites.err = 'Stage 2 조각 자리 없음'; }
    else {
      const frag = content.slice(i, j + S2_END.length);
      content += `\n;module.exports.__h1587 = { boot: function () { const ZONE_ID = 'h1587'; ${frag}; return npcTotal; }, kept: _t1587Kept, restore: _t747Restore, seedBoot: _t833Boot };\n`;
    }
  }
  if (filename === ONB && ACTIVE === 'noSaved') { const b = BAITS.noSaved, n = content.split(b.at[0]).length - 1; sites.n += n; if (n !== 1) sites.err = '미끼 자리 ' + n + '번'; content = content.replace(b.at[0], b.at[1]); }
  return _c.call(this, content, filename);
};
function fresh(mods) {   // 새 프로세스 흉내 — 해당 모듈만 캐시에서 지우고 다시 싣는다(모듈 상태 · 손잡이 상수가 처음부터)
  for (const k of Object.keys(require.cache)) if (k.indexOf(SV) === 0 || k.indexOf(path.join(ROOT, 'sim')) === 0) delete require.cache[k];
  return mods.map((m) => require(path.join(SV, m)));
}
const quiet = (f) => { const l = console.log; console.log = () => {}; try { return f(); } finally { console.log = l; } };

// ═════════════════ ⓐ 도착 지점 ═══════════════════════════════════════════════════════════
const W = 160;   // 꾸민 세계 — 평지 160 × 160 · 물 한 줄(x = 28 · 서쪽 마을 곁) · 바위는 하네스가 칸마다 더한다
function mkTa(rocks) {
  const R = rocks || new Set();
  const water = (x, y) => x === 28 && y >= 0 && y < W;
  const out = (x, y) => x < 0 || y < 0 || x >= W || y >= W;
  return { isBlocked: (x, y) => out(x, y) || water(x, y) || R.has(x + ',' + y), isWater: (x, y) => !out(x, y) && water(x, y), elev: () => 0.5, fert: () => 0.5, landValue: null };
}
function ring(R) { const b = []; for (let d = -R; d <= R; d++) { b.push(d, -R, 0, d, R, 0); if (Math.abs(d) < R) b.push(-R, d, 0, R, d, 0); } return b; }
const CENTERS = [[34, 60], [80, 60], [120, 60], [80, 110], [120, 110]];
const mkList = (R) => CENTERS.map(([cx, cy], i) => ({ id: i + 1, name: 'v' + (i + 1), cx, cy, pop: 20, r: 0, b: ring(R + (i % 2)) }));
function onbRun(db, list, ta, bait) {
  ACTIVE = bait || null;
  const [Onb] = fresh(['onboarding.js']);
  ACTIVE = null;
  const host = { SimVillages: { clientVillages: () => list, lifeDebug: () => ({ villages: [] }) }, ZONE: { zoneWidth: W * 32, zoneHeight: W * 32 }, ZONE_ID: 'h1587', db, players: new Map(), _ta: ta,
    send: () => {}, gameDay: () => 0, foodItems: new Set() };
  quiet(() => Onb.init(host));
  const m = Onb.arrivals(), snap = {};
  for (const [k, v] of m) snap[k] = { cx: v.cx, cy: v.cy, x: v.x, y: v.y, kind: v.kind };
  return { stat: Onb.__probe.arrStat(), snap, rows: (() => { try { return db.prepare('SELECT vid, a FROM onboarding_arrival ORDER BY vid').all(); } catch (e) { return null; } })() };
}
const J = (x) => JSON.stringify(x);
function checksA(bait) {
  const L = [];
  const N = CENTERS.length;
  // ⓐ① 첫 부팅 — 굽고 적는다
  const db = new DatabaseSync(':memory:');
  let A1, A2, A3, A4, empty;
  try {
    A1 = onbRun(db, mkList(10), mkTa(), bait);
    L.push(['ⓐ①', A1.stat.baked === N && A1.stat.loaded === 0 && A1.rows && A1.rows.length === N && Object.keys(A1.snap).length === N,
      `ⓐ① 첫 부팅 — 마을 ${N}곳을 굽고 표에 ${N}줄이 선다(적힌 것 0 · 새로 구움 ${N})`, J({ stat: A1.stat, rows: A1.rows && A1.rows.length })]);
    // ⓐ② 영토를 바꾼 채 다시 뜸
    A2 = onbRun(db, mkList(14), mkTa(), bait);
    empty = onbRun(new DatabaseSync(':memory:'), mkList(14), mkTa(), null);   // 전제 — 영토만 바꾼 새 DB(운영 글자 · 미끼 없이)는 달리 굽는다
    const diffN = Object.keys(A1.snap).filter((k) => J(A1.snap[k]) !== J(empty.snap[k])).length;
    L.push(['ⓐ②', diffN >= 1 && A2.stat.loaded === N && A2.stat.baked === 0 && J(A2.snap) === J(A1.snap),
      `ⓐ② 영토를 바꾼 채 다시 뜨면 도착 지점이 처음 구운 값 그대로다(적힌 ${N} · 새로 구움 0) — [전제] 영토만 바꾼 새 DB 는 ${diffN}곳이 달리 구워진다`, J({ stat: A2.stat, same: J(A2.snap) === J(A1.snap), diffN })]);
    // ⓐ③ 적힌 칸이 막힌 지형 — 그 마을만 다시 굽는다
    const k = 3, saved = A1.snap[k], rocks = new Set([saved.cx + ',' + saved.cy]);
    A3 = onbRun(db, mkList(14), mkTa(rocks), bait);
    const others = Object.keys(A1.snap).filter((x) => +x !== k).every((x) => J(A3.snap[x]) === J(A1.snap[x]));
    const re = A3.snap[k];
    L.push(['ⓐ③', A3.stat.stale === 1 && A3.stat.loaded === N - 1 && A3.stat.baked === 1 && others && re && !(re.cx === saved.cx && re.cy === saved.cy) && !rocks.has(re.cx + ',' + re.cy),
      `ⓐ③ 적힌 칸이 막힌 지형이면 그 마을 하나만 다시 굽는다(다시 1 · 적힌 ${N - 1} · 나머지 값 그대로 · 새 칸은 안 막힘)`, J({ stat: A3.stat, others, saved: [saved.cx, saved.cy], re: re && [re.cx, re.cy] })]);
  } catch (e) { L.push(['ⓐ0', false, 'ⓐ 판이 죽었다', String(e && e.stack || e).slice(0, 300)]); }
  // ⓐ④ 표 없는 옛 DB
  try {
    const old = new DatabaseSync(':memory:'); old.exec('CREATE TABLE onboarding (player_id TEXT PRIMARY KEY, zone TEXT)');
    A4 = onbRun(old, mkList(10), mkTa(), bait);
    L.push(['ⓐ④', A4.stat.baked === N && A4.stat.loaded === 0 && A4.rows && A4.rows.length === N,
      `ⓐ④ 도착 표가 없는 옛 DB 로 init 해도 죽지 않고 ${N}곳을 굽고 적는다`, J({ stat: A4.stat, rows: A4.rows && A4.rows.length })]);
  } catch (e) { L.push(['ⓐ④', false, 'ⓐ④ 옛 DB init 이 죽었다', String(e && e.message)]); }
  return L;
}

// ═════════════════ ⓑ 저장 몸 되살림 ═══════════════════════════════════════════════════════
const SZ = 32, NAMES = ['갑촌', '을촌', '병촌', '정촌'], POPS = [6, 9, 12, 7];
function world(M, econs, ids) {
  const players = new Map(), npcs = new Set();
  let n = 1;
  const deps = {
    players, npcs, broadcast: () => {},
    spawnNpc: (q) => { const id = q.pid != null ? q.pid : 'p' + (n++); if (q.pid != null) { const k = +String(q.pid).replace(/^p/, ''); if (k >= n) n = k + 1; }
      const p = { pid: id, playerId: `npc_t1587_${id}`, x: q.x, y: q.y, vx: 0, vy: 0, hp: 100, maxHp: 100, isNpc: true, simJob: 'farmer', inventory: {},
        tribeId: q.villageId || null, npcHomeX: q.npcHomeX, npcHomeY: q.npcHomeY, npcWorkX: q.npcWorkX, npcWorkY: q.npcWorkY }; players.set(id, p); npcs.add(id); return p; },   // 요청 pid 를 지킨다(운영 존과 같다)
    isTerrainBlockedLocal: () => false, moveSpeed: 64, corpseMs: 300000, deathDrop: () => 0,
    setHp: require('./lib-hp-door').makeSetHp(() => {}),
    t1372Pid: { set: (v) => { n = Math.max(n, v | 0); }, get: () => n },
  };
  const vils = NAMES.map((name, i) => {
    const e = econs ? econs[i] : M.econ.createVillage({ fertility: 1, water: 1, stone: 1, ore: 1, wood: 1, game: 1, size: 60, arable: 1, initialPop: POPS[i], name });
    const C = { cx: 200 + i * 120, cy: 200 };
    const housesPx = [0, 1, 2, 3].map((h) => ({ x: (C.cx - 6 + h * 4) * SZ + SZ / 2, y: (C.cy + 8) * SZ + SZ / 2 }));
    return { dbId: i + 1, name, ccx: C.cx, ccy: C.cy, econ: e, npcPids: [], housesPx, _maxRPx: 40 * SZ };
  });
  const Wd = { day: 400, seed: 7 };
  const H = M.V.__p3Bind({ ready: true, zoneId: 'test', deps, villages: vils, byDbId: new Map(vils.map((v) => [v.dbId, v])), byEcon: new Map(vils.map((v) => [v.econ, v])),
    world: Wd, routeCache: new Map(), _route: null, _distCtx: null, roads: null, villageSeed: 1020, econ: undefined, epoch: 0, dayMs: 30000, lastGameDay: Wd.day, bodyExits: new Map(), _bxTickAt: 0 });
  return { H, vils, players, deps };
}
const pidsOf = (T) => T.vils.map((v) => v.npcPids.slice());
function loadV(bait, cap = '1') {
  if (cap == null) delete process.env.VILLAGE_NPC_CAP; else process.env.VILLAGE_NPC_CAP = cap; process.env.ENABLE_VILLAGES = '0'; delete process.env.T1340_RESUME_EXACT;
  ACTIVE = bait || null; sites.n = 0; sites.err = null;
  const [econ, V] = fresh(['../sim/economy-sim.js', 'villages.js']);
  ACTIVE = null;
  return { econ, V };
}
// 한 판: 상한 1 · 전쟁 뒤 남은 몸(econ 인구만큼 선 몸) → 끊는 자리 `cutAt`('early' = 서고 곧 · 'late' = 하루 동기 · 출생 · 죽음 뒤) → 되살림 → 이틀 동기
function lineB(cutAt, bait) {
  // 1) 안 끈 세계(기준) — 운영 글자에 미끼 없이. 상한 1 이지만 전쟁 뒤처럼 몸이 econ 인구만큼 서 있다(`spawnOneNpc` 직접)
  const M0 = loadV(null), T0w = world(M0);
  for (const vil of T0w.vils) for (let i = 0; i < vil.econ.npcs.length; i++) T0w.H.spawnOneNpc(vil);
  T0w.H.state._t1340Shut = false;
  const POPSYNC = 2;
  if (cutAt === 'late') {   // 하루 동기 · econ 출생 한 · 죽음 하나 — 저장 pid 가 연번이 아니게
    for (const vil of T0w.vils) T0w.H.syncVillagePop(vil, POPSYNC);
    for (const vil of T0w.vils) { const e = vil.econ; e.npcs.push(Object.assign({}, e.npcs[e.npcs.length - 1], { id: 'e_t1587_' + vil.dbId, age: 0 })); T0w.H.spawnOneNpc(vil); e.npcs.splice(1, 1); }
  }
  const before = pidsOf(T0w);
  T0w.H.state._t1340Shut = true;   // 종료 저장(`t728Shutdown`) 순간 — 몸 줄에 `$p` · `np` 가 실린다
  const saved = T0w.vils.map((vil) => T0w.H.serializeEcon(vil.econ));
  T0w.H.state._t1340Shut = false;
  const ref = [];   // 기준: 안 끈 세계의 다음 이틀(하루 `POP_SYNC_PER_DAY`)
  for (let d = 0; d < 2; d++) { for (const vil of T0w.vils) T0w.H.syncVillagePop(vil, POPSYNC); ref.push(pidsOf(T0w)); }
  // 2) 되살림 — 새로 적재 · econ 되살림 · 부팅 Stage 2(운영 글자 조각) · 이틀 동기
  const M1 = loadV(bait);
  const econs = saved.map((s) => M1.V.__p3Bind({}).restoreEcon(s, M1.econ));
  const T1 = world(M1, econs);
  const baitSites = { n: sites.n, err: sites.err };
  const tot = quiet(() => M1.V.__h1587.boot());
  const after = pidsOf(T1), days = [];
  for (let d = 0; d < 2; d++) { for (const vil of T1.vils) T1.H.syncVillagePop(vil, POPSYNC); days.push(pidsOf(T1)); }
  return { before, after, ref, days, tot, baitSites };
}
function checksB(bait) {
  const L = [];
  for (const cut of ['early', 'late']) {
    let r;
    try { r = lineB(cut, bait); } catch (e) { L.push(['ⓑ0' + cut, false, `ⓑ 판이 죽었다(${cut})`, String(e && e.stack || e).slice(0, 300)]); continue; }
    if (r.baitSites.err) { L.push(['ⓑ0' + cut, false, 'ⓑ 미끼 · 조각 자리', r.baitSites.err]); continue; }
    const big = r.before.every((p) => p.length > 1);   // 전제 — 저장 몸이 상한(1)보다 많다
    const L1 = J(r.after) === J(r.before);
    L.push(['ⓑ①' + cut, big && L1, `ⓑ① 상한 1 · 저장 몸이 상한보다 많아도 되살린 직후 몸 수 · pid 차례가 저장과 같다(${cut === 'early' ? '일찍 끊음' : '하루 동기 · 출생 · 죽음 뒤 늦게 끊음'})`,
      J({ before: r.before.map((p) => p.length), after: r.after.map((p) => p.length) })]);
    const d1 = r.days[0].map((p, i) => r.before[i].length - p.length);
    L.push(['ⓑ②' + cut, d1.every((x) => x === 2) && J(r.days[0]) === J(r.ref[0]) && J(r.days[1]) === J(r.ref[1]),
      `ⓑ② 다음 날 동기 뒤 하루 2 만큼만 줄고 안 끈 세계와 pid 차례가 같다 · 이틀째도(${cut})`, J({ d1, got: r.days.map((d) => d.map((p) => p.length)), ref: r.ref.map((d) => d.map((p) => p.length)) })]);
  }
  return L;
}
// ⓑ③ 일부만 선 마을(저장 몸 수 ≠ 되살린 수 — 자리 차례 어긋남)은 종전 길: 부팅 동기가 목표(상한 1)까지 맞춘다 — 미끼가 이 줄까지 죽이는 사본이 아님을 가르는 대조
function checkB3() {
  try {
    const M0 = loadV(null), T = world(M0);
    for (const vil of T.vils) for (let i = 0; i < vil.econ.npcs.length; i++) T.H.spawnOneNpc(vil);
    T.H.state._t1340Shut = true;
    const saved = T.vils.map((vil) => T.H.serializeEcon(vil.econ));
    const objs = saved.map((s) => JSON.parse(s)); objs[0]._t747Body.rows.forEach((r) => { delete r.$p; });   // 첫 마을만 저장 pid 를 지운다(옛 저장 꼴)
    const M1 = loadV(null);
    const econs = objs.map((o) => M1.V.__p3Bind({}).restoreEcon(JSON.stringify(o), M1.econ));
    const T1 = world(M1, econs);
    quiet(() => M1.V.__h1587.boot());
    const n = T1.vils.map((v) => v.npcPids.length);
    return ['ⓑ③', n[0] === 1 && n.slice(1).every((x, i) => x === T.vils[i + 1].npcPids.length), 'ⓑ③ 저장 pid 가 없는 마을은 종전 길 — 부팅 동기가 상한(1)까지 한 번에 맞추고 나머지 마을은 저장 몸 그대로', J({ n })];
  } catch (e) { return ['ⓑ③', false, 'ⓑ③ 판이 죽었다', String(e && e.stack || e).slice(0, 300)]; }
}

if (require.main !== module) { module.exports = { loadV, world, quiet, pidsOf, fresh }; return; }

// ═════════════════ 판정 ═══════════════════════════════════════════════════════════════
let pass = 0, fail = 0;
const ok = (c, m, d) => { if (c) pass++; else fail++; console.log(`  ${c ? '✓' : '✗'} ${m}${d ? ' — ' + d : ''}`); };
console.log('\n=== T1587 — 하루 중 아무 때나 껐다 켜도 같은 세계(도착 지점 표 · 상한 넘는 저장 몸) ===');
for (const [, c, m, d] of checksA(null)) ok(c, m, d);
for (const [, c, m, d] of checksB(null)) ok(c, m, d);
{ const [, c, m, d] = checkB3(); ok(c, m, d); }
console.log('\n  ── 미끼(이 파일 안 · 바꾼 자리 꼭 1곳 · 빨강 줄 단언)');
const RED = (L) => L.filter((x) => !x[1]).map((x) => x[0]).sort();
const A_ALL = ['ⓐ②', 'ⓐ③'];   // 적힌 것을 안 보면 — ⓐ① ④ 는 굽기만 보므로 그대로 초록 · ② ③ 이 빨강
const B_ALL = ['ⓑ①early', 'ⓑ①late', 'ⓑ②early', 'ⓑ②late'];
function baitRun(name) {
  sites.n = 0; sites.err = null;
  if (name === 'noSaved') {
    const a = checksA('noSaved'); const sn = sites.n, se = sites.err;   // 바꾼 자리 수는 싣을 때마다 센다 — 한 싣기당 1
    const b = checksB(null).concat([checkB3()]);
    return { red: RED(a).concat(RED(b)).sort(), sites: sn, err: se };
  }
  const a = checksA(null); const b = checksB('keptIgnored');
  return { red: RED(a).concat(RED(b)).sort(), sites: sites.n, err: sites.err };
}
{
  // 바꾼 자리 수: 싣는 판마다 정확히 1 — 미끼 하나당 싣기 횟수를 따로 센다
  const r1 = baitRun('noSaved'), want1 = A_ALL.slice().sort();
  ok(J(r1.red) === J(want1) && !r1.err && r1.sites > 0 && r1.sites === 4, `미끼 — 적힌 도착 지점을 안 보고 늘 굽는 사본(바꾼 자리 1곳 × 싣기 4번) → 빨강 줄이 꼭 {${want1.join(', ')}} · ⓑ 초록`, `자리 ${r1.sites}(싣기마다 1) · 빨강 {${r1.red.join(', ')}}${r1.err ? ' · ' + r1.err : ''}`);
  const r2 = baitRun('keptIgnored'), want2 = B_ALL.slice().sort();
  ok(J(r2.red) === J(want2) && !r2.err, `미끼 — 부팅 동기가 \`_t1587Kept\` 를 무시하고 \`Infinity\` 를 주는 사본(바꾼 자리 1곳) → 빨강 줄이 꼭 {${want2.join(', ')}} · ⓐ 초록`, `빨강 {${r2.red.join(', ')}}${r2.err ? ' · ' + r2.err : ''}`);
}
console.log(`\n=== ${pass}/${pass + fail} 통과 · ${((Date.now() - T0) / 1000).toFixed(1)}초 ===`);
process.exit(fail ? 1 : 0);

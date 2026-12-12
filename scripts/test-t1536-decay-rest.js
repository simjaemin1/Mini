// @regress
// @bait 9
// === scripts/test-t1536-decay-rest.js — T1536 낡으면 제 기능을 덜 한다(나머지): 바닥 · 계단은 걸음이 · 움집 화덕은 지붕만큼 · 집 노후는 한 장부 ===============
//   (★재민 판정 38 · 100 · T1454 회부 2 · 11 · 12 · 09-23 추상 없애기 · 손잡이 `T1536_DECAY_REST` — `T1438_DECAY` · `T1454_SLOW` 켬 안에서만)
// 판(운영 함수 그대로 · 사본 0 · 하네스는 카드 식 m(x) = (1 + a) ÷ (x + a) · a 0.25 로 잰다 — 정본을 베끼지 않는다):
//   ㉮ 셈(`server/decay.js` 순수)
//      ①a 걸음 배율 = 1 ÷ m(x) — 새것 1 · 절반 0.6 · ¼ 0.4 · 0 = 0.2(다 낡으면 5배 느림) · 0 바로 위와 이어진다(튀는 자리 0) · x 가 늘면 는다(부호)
//      ①b 화덕 배수 = m(지붕) — 1 · 1.67 · 0 = 5(고장 아님 — 지붕 없는 움집 = 비 맞는 불) · 이어진다 · 지붕이 늘면 준다(부호)
//      ①c 손잡이 — '1' · '2' 만 켬 · `T1438_DECAY` · `T1454_SLOW` 가 둘 다 켜져야 선다
//   ㉯ 존 켬(아이 · zone.js 그대로 · 낡음 시계 주입)
//      ②a 바닥 — 그 칸에 선 몸(플레이어 · NPC 같은 줄)의 걸음 배율 = 1 ÷ m(바닥 몫) · 새 바닥 1 · 바닥 없는 칸 1 · 다른 층 바닥은 안 닿는다
//      ②b 계단 — 계단 칸(오르내림 술어 그대로)의 몸 = 1 ÷ m(계단 몫) ②c 0 — 부서짐 표지는 T1438 그대로 · 걸음은 0.2(0 바로 위와 이어진다)
//      ②d 움집 바닥(태그 `hut` — 땅)은 안 느려진다 ②e 몸이 실제로 느려진다 — 공유 적분기(`move-model.stepMove`)에 그 배율을 넣은 걸음 = 배율배 · 서버 이동 두 줄이 그 배율을 곱한다
//      ②f 고친다 — 판자 하나 넣으면 그 자리에서 걸음이 돌아온다 · `t1536_walk` 알림(같은 수) ②g 날이 가면 낡은 만큼 느려진다(하루 조각 · 걸음 칸 기억이 다시 묻는다)
//      ②h 움집 화덕 — 요리 시간 × m(그 움집 지붕) · 지붕 0 = 5배(고장 아님 · 대기열이 받는다) · 마을 장인 몸 같은 배수 · 제작 창 머리 "지붕"
//   ㉰ 집 칸 이음줄(villages.js · econ — 아이)
//      ③a 지은 침상 = 집마다 침상 6 × 뼈대 × 지붕의 합 · 지붕 0 이면 그 집 0 · 몫이 늘면 는다 · 이어진다 · 날마다 econ 칸(`_mapBeds` · 표지 `_t1536`)에 적는다
//      ③b 주거가 지은 침상에 묶인 마을(T958)은 지은 층도 같은 몫으로 견준다 — 낡은 집 스무 채(몫 0.9)에서 방아쇠가 선다(칸 수로 견주면 영영 안 선다)
//      ④a '2' = 추상 노후 걷음 — 표지가 선 마을의 주거는 안 닳는다 · '1' 과 끔은 하루 0.15 % 닳는다 · 표지 없는 마을은 '2' 에서도 닳는다(이음줄이 먼저)
//      ④b 걷은 통나무를 다른 수로 메우지 않는다 — '2' 의 집 줄 통나무 0 · 끔 · '1' 은 닳은 몫을 통나무로 다시 채운다(자명 통과 금지)
//      ④c T958 마을 — 주거를 낡은 침상 밑으로 내린다('1' · '2') · '2' 면 계획 주거도 안 닳는다 · 끔은 종전(내리지 않음 · 계획 주거 닳음)
//   ㉱ 존 끔(`T1536_DECAY_REST` 없음 · 낡음 · 느려짐 켬) — 종전: 낡은 바닥 · 계단도 걸음 1 · 화덕 1배 · `walk` 칸 · `t1536_walk` 알림 0
//   ㉲ 단위 — 하루 길이를 바꿔도(250ms ↔ 24분) 같은 날수면 같은 걸음 · 체력 단위가 달라도(바닥 40 · 계단 60) 같은 몫이면 같은 걸음
//   ㉳ 서버 · 클라 — 같은 칸 같은 수(클라 `t1536WalkMultAt` · 계단 캐시를 떼어 서버가 낸 건물을 그대로 먹인다) · 걸음 예측이 그 수를 곱한다 · 알림을 받는다
//   미끼 아홉(이 파일 안 · 자리 꼭 한 번 · 빨강 줄 단언): 지붕 0 인 집이 침상을 주는 사본 · 두 장부가 같이 닳는 사본 둘(주거 · 계획 주거) · 걷은 통나무를 다른 수로 메우는 사본 ·
//      낡은 바닥이 그대로 빠른 사본 · 끔에서 한 칸이라도 다른 사본 · 화덕이 지붕을 안 읽는 사본 · 0 에서 고장(튀는) 사본 · 클라만 다른 사본.
// 실행: node scripts/test-t1536-decay-rest.js
'use strict';
if (require.main === module) require('./lib-port').noCentral();   // central 없이 존을 띄운다
const path = require('path'), fs = require('fs');
const { spawnSync } = require('child_process');
const LB = require('./lib-bait');   // 미끼 사본의 바꾼 자리를 센다
const ROOT = path.join(__dirname, '..');
const ZFILE = path.join(ROOT, 'server', 'zone.js'), DFILE = path.join(ROOT, 'server', 'decay.js'), VFILE = path.join(ROOT, 'server', 'villages.js');
const EFILE = path.join(ROOT, 'sim', 'economy-sim.js'), CFILE = path.join(ROOT, 'public', 'client', '20-r2-visibility.js');
const BAITS = {
  roof0: { file: VFILE, at: ['s += per * (P ? P.v.frame * P.v.roof : 1);', 's += per * (P ? P.v.frame : 1);   /* 미끼 — 지붕 0 인 집도 침상을 준다 */'] },
  twoA: { file: EFILE, at: ['  const _hd = (_t1536 && T1536_STEP === 2) ? 0 : HOUSE_DECAY;', '  const _hd = HOUSE_DECAY;   /* 미끼 — 두 장부가 같이 닳는다(주거) */'] },
  twoB: { file: EFILE, at: ['v.housing / (1 - _hd)) * (1 - _hd);', 'v.housing / (1 - HOUSE_DECAY)) * (1 - HOUSE_DECAY);   /* 미끼 — 두 장부가 같이 닳는다(계획 주거) */'] },
  refill: { file: EFILE, at: ['  v.housing *= (1 - _hd);   // 노후화', '  v.housing *= (1 - _hd);   // 노후화\n  if (_hd === 0 && _t1536) { const _w = _h0 * HOUSE_DECAY * HOUSE_WOOD; v.storage.wood = Math.max(0, (v.storage.wood || 0) - _w); }   /* 미끼 — 걷은 통나무를 다른 수로 메운다 */'] },
  floorFast: { file: ZFILE, at: ['  return f ? _t1536WalkOf(f) : 1;', '  return 1;   /* 미끼 — 낡은 바닥이 그대로 빠르다 */'] },
  offDiff: { file: ZFILE, at: ['  if (T1536_REST) return _t1536WalkMul(p);', '  if (T1438_DECAY) return _t1536WalkMul(p);   /* 미끼 — 끔에서도 바닥이 걸음을 늦춘다 */'] },
  hearth: { file: ZFILE, at: ['  if (T1536_REST && b && b.hearth && b.carrier) {', '  if (false && T1536_REST && b && b.hearth && b.carrier) {   /* 미끼 — 화덕이 지붕을 안 읽는다 */'] },
  zero: { file: DFILE, at: ['function t1536Mult(x) { return t1454Slow(x > 0 ? x : Number.MIN_VALUE); }', 'function t1536Mult(x) { return t1454Slow(x); }   /* 미끼 — 0 에서 고장(튄다) */'] },
  client: { file: CFILE, at: ["    if (s) return typeof s.stair.walk === 'number' ? s.stair.walk : 1;", '    if (s) return 1;   /* 미끼 — 클라만 계단을 그대로 걷는다 */'] },
};
function baitHook(name) {
  const bait = name && name !== '-' ? BAITS[name] : null; if (!bait) return;
  const Module = require('module'), _c = Module.prototype._compile;
  Module.prototype._compile = function (content, filename) {
    if (filename === bait.file) {
      const n = LB.count(content, bait.at[0]);
      if (n !== 1) { process.stdout.write('@@' + JSON.stringify({ baitErr: `미끼 자리 ${n}번` }) + '\n'); process.exit(3); }
      content = content.replace(bait.at[0], bait.at[1]);
    }
    return _c.call(this, content, filename);
  };
}
const A = 0.25;
const mCard = (x) => (1 + A) / ((x > 0 ? Math.min(1, x) : 0) + A);   // 카드 식(판정 100 · 0 은 0 바로 위 값)
const wCard = (x) => 1 / mCard(x);

// ── ㉮ 셈 아이 ──────────────────────────────────────────────────────────────────
function pureOf(D) {
  const xs = [1, 0.5, 0.25, 1e-12, 0, -1, 1.5];
  const sweep = []; for (let i = 0; i <= 10000; i++) sweep.push(i / 10000);
  let jumpW = 0, jumpM = 0, monoW = true, monoM = true, prevW = null, prevM = null;
  for (const x of sweep) {
    const w = D.t1536Walk(x), m = D.t1536Mult(x);
    if (prevW != null) { jumpW = Math.max(jumpW, Math.abs(w - prevW)); jumpM = Math.max(jumpM, Math.abs(m - prevM)); if (!(w >= prevW)) monoW = false; if (!(m <= prevM)) monoM = false; }
    prevW = w; prevM = m;
  }
  const fin = (v) => (Number.isFinite(v) ? v : null);
  return { w: xs.map((x) => fin(D.t1536Walk(x))), m: xs.map((x) => fin(D.t1536Mult(x))), jumpW, jumpM, monoW, monoM,
    z: { w0: fin(D.t1536Walk(0)), w1: fin(D.t1536Walk(1e-12)), m0: fin(D.t1536Mult(0)), m1: fin(D.t1536Mult(1e-12)) }, on: D.REST_ON, step: D.REST_STEP };
}
function pureChild(bait) { baitHook(bait); process.stdout.write('@@' + JSON.stringify(pureOf(require(DFILE))) + '\n'); process.exit(0); }

// ── ㉯ ㉱ ㉲ 존 아이 ─────────────────────────────────────────────────────────────
function zoneChild(mode, bait, dayMs) {
  const TMP = require('./lib-tmp').file('t1536z', '.db');   // 제 DB 는 판 끝에 지운다
  Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(require('./lib-port').port(39790)), DB_PATH: TMP,
    ENABLE_VILLAGES: '0', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0', T1065_TOOL_GATE: '0', T1438_DECAY: '1', T1454_SLOW: '1', E2E_GIVE: '1' });
  if (mode === 'off') delete process.env.T1536_DECAY_REST; else process.env.T1536_DECAY_REST = '2';
  if (dayMs) process.env.VILLAGE_DAY_MS = String(dayMs); else delete process.env.VILLAGE_DAY_MS;
  baitHook(bait);
  const _log = console.log; console.log = () => {}; console.warn = () => {}; console.error = () => {};
  process.on('uncaughtException', (e) => { process.stdout.write('@@' + JSON.stringify({ err: String(e && e.stack).slice(0, 900) }) + '\n'); process.exit(4); });
  const Zone = require(ZFILE);
  console.log = _log;
  const H = Zone.__testBind(), BS = H.BUILDING_SIZE, F = H.Facility, MM = require(path.join(ROOT, 'public', 'move-model.js'));
  const out = { on: !!H.T1536_REST };
  const notes = [];
  const mkP = (id, cx, cy, extra) => Object.assign({ playerId: id, pid: 'p_' + id, name: id, ws: { readyState: 1, send: (s) => { try { notes.push(JSON.parse(s)); } catch (e) {} } },
    x: cx * BS + BS / 2, y: cy * BS + BS / 2, floor: 0, inventory: {}, vp: 0, hunger: 100, thirst: 100, hp: 100, toolItems: [], lastAttackAt: 0, tribeId: null, isDown: false }, extra || {});
  const meta = H._t1438Meta ? H._t1438Meta() : null;
  const DAYMS = H._t1438DayMs(), OFF = H._t1402Stat().off, EP = meta ? meta.epoch : 0;
  let T = EP + 1000; H._t1332SetClock(() => T);
  const DAY = (n) => { T = EP + n * DAYMS; return H._t1438Now(); };
  let now = DAY(0);
  const mk = (type, cx, cy, owner, extra) => { const b = H._liveBuildRow(type, cx * BS + BS / 2, cy * BS + BS / 2, Object.assign({ floor: 0 }, extra || {}), owner, owner); b._born = T + OFF; return b; };
  const setX = (b, x) => { const M = H._t1438Hp(b).max; b.data.hp = x * M; b.data.dkT = H._t1438Now(); delete b.data.damaged; };
  const xOf = (b) => { const h = H._t1438Hp(b); return h ? h.hp / h.max : null; };
  // 건물 — 계단을 먼저(계단 칸 캐시가 처음 물을 때 한 번 굽는다)
  const ST = mk('stair', 1200, 1000, 'ps', { dir: 'N' });   // 칸 (1200,1000) · (1200,999) · (1200,998)
  const F1 = mk('floor', 1100, 1000, 'p1'), F2 = mk('floor', 1102, 1000, 'p1'), F3 = mk('floor', 1104, 1000, 'p1'), F4 = mk('floor', 1106, 1000, 'p1');
  F3.floor = 1; F3.data.floor = 1;   // 위층 바닥
  const R = [1300, 1000, 1305, 1003];   // 움집 발자국(6×4)
  const HF = mk('floor', 1301, 1001, 'p1', { hut: R });   // 움집 바닥(땅 — 그 움집의 몸)
  setX(F1, 0.5); setX(F3, 0.5); setX(ST, 0.25); setX(F4, 1e-6);
  // ②a ~ ②d — 몸이 선 칸의 걸음 배율(플레이어 · NPC 같은 줄)
  const bodies = {
    P1: mkP('p1', 1100, 1000), N1: mkP('n1', 1100, 1000, { isNpc: true, simJob: 'farmer' }), P2: mkP('p2', 1102, 1000), P3a: mkP('p3a', 1104, 1000), P3b: mkP('p3b', 1104, 1000, { floor: 1 }),
    PS: mkP('ps', 1200, 999), PH: mkP('ph', 1301, 1001), P0: mkP('p0', 1110, 1000), PB: mkP('pb', 1100, 1000, { isNpc: true, simJob: 'bandit' }),
  };
  for (const p of Object.values(bodies)) H.players.set(p.playerId, p);
  out.walk = {}; for (const [k, p] of Object.entries(bodies)) out.walk[k] = H._streamWalkMul(p);
  out.x = { F1: xOf(F1), F2: xOf(F2), F3: xOf(F3), ST: xOf(ST), F4: xOf(F4), HF: xOf(HF) };
  out.max = { floor: H._t1438Hp(F1).max, stair: H._t1438Hp(ST).max };
  // ②e 몸이 실제로 느려진다 — 공유 적분기에 그 배율을 넣은 걸음(서버 이동 모델 · 같은 인자) · 늘 같은 입력 4초
  const walkPx = (g) => { let st = { vx: 0, vy: 0 }, px = 0; for (let i = 0; i < 80; i++) { const r = MM.stepMove(st, { wx: 1, wy: 0, sprint: false, bodyMult: 1, aim: false, groundMult: g }, 0.05, H.MOVE_PARAMS); st = { vx: r.vx, vy: r.vy }; px += r.dx; } return { px, v: st.vx }; };
  out.move = { fresh: walkPx(H._streamWalkMul(bodies.P2)), worn: walkPx(H._streamWalkMul(bodies.P1)), npcMul: H._streamWalkMul(bodies.N1) };
  // ②f 고친다 — 계단에 판자 하나(계단 = 판자 4 → ¼ 오른다) · 바닥에 판자 하나(바닥 = 판자 1 → 다 찬다)
  bodies.PS.inventory = { plank: 1 }; bodies.P1.inventory = { plank: 1 };
  notes.length = 0;
  H._t1438Repair(bodies.PS, { buildingId: ST.id, part: 'body', item: 'plank' });
  H._t1438Repair(bodies.P1, { buildingId: F1.id, part: 'body', item: 'plank' });
  const sent = notes.filter((m) => m.type === 't1536_walk');
  out.fix = { stX: xOf(ST), stW: H._streamWalkMul(bodies.PS), f1X: xOf(F1), f1W: H._streamWalkMul(bodies.P1), npcW: H._streamWalkMul(bodies.N1), plank: [bodies.PS.inventory.plank || 0, bodies.P1.inventory.plank || 0],
    sent: sent.map((m) => ({ id: m.id === ST.id ? 'ST' : m.id === F1.id ? 'F1' : m.id, walk: m.walk })) };
  // ②g 날이 간다 — 400날 · 하루 조각이 바닥을 다시 읽는다(F2 새것 → 낡음 · F4 0 에 닿아 부서짐)
  const g0 = H._t1536Gen ? H._t1536Gen() : null;
  now = DAY(400);
  H._t1438Eval(F2, now, 'day'); H._t1438Eval(F4, now, 'day');
  out.day = { f2X: xOf(F2), f2W: H._streamWalkMul(bodies.P2), f4X: xOf(F4), f4W: H._streamWalkMul(mkP('p4', 1106, 1000)), f4Dmg: !!(F4.data && F4.data.damaged), gen: [g0, H._t1536Gen ? H._t1536Gen() : null], f2Field: F2.walk };
  // ②h 움집 화덕 — 앵커(움집 · 지붕 · 뼈대) + 캐리어 바닥(발자국 오른아래 칸 · 태그 `hut`)
  const ax = ((R[0] + R[2] + 1) / 2) * BS, ay = ((R[1] + R[3] + 1) / 2) * BS;
  const AN = H._liveBuildRow('hut', ax, ay, { floor: 0 }, 'p9', 'p9'); AN._born = T + OFF;
  const CR = mk('floor', R[2], R[3], 'p9', { hut: R });
  const hearths = H._facilities().filter((e) => e.hearth && e.carrier === CR);
  const he = hearths[0] || null;
  const setRoof = (v) => { AN.data.dk = { t: H._t1438Now(), v: { roof: v, frame: 1 } }; };
  const cook = (id) => ({ id, kind: 'cook', label: '시험', owner: 'p9', items: { meat_cooked: 1 } });
  out.hearth = { n: hearths.length, base: F.CRAFT_MS.cook };
  if (he) {
    setRoof(1); const s1 = H._t1454Slow(he, true), q1 = F.enqueue(he, cook('h1'), 1000); F.clear(he);
    setRoof(0.5); const s5 = H._t1454Slow(he, true), q5 = F.enqueue(he, cook('h5'), 1000); F.clear(he);
    const art = H._facilityNearDep('cook', he.x, he.y, BS), panel = H._t1454Panel(he);
    setRoof(0); const s0 = H._t1454Slow(he, true), q0 = F.enqueue(he, cook('h0'), 1000); F.clear(he);
    const art0 = H._facilityNearDep('cook', he.x, he.y, BS);
    out.hearth = Object.assign(out.hearth, { s1, s5, s0, ms1: q1.job ? q1.job.ms : null, ms5: q5.job ? q5.job.ms : null, ms0: q0.job ? q0.job.ms : null, ok0: !!q0.ok, err0: q0.err || null,
      art: art ? art.m : 'none', art0: art0 ? art0.m : 'none', panel: panel.slow || null });
  }
  // ㉳ 서버 · 클라 — 서버가 낸 건물(JSON 그대로)과 그 칸의 서버 답
  if (out.on) {
    out.cli = { ref: [] };
    for (const [cx, cy, fl] of [[1200, 1000, 0], [1200, 999, 0], [1200, 998, 0], [1102, 1000, 0], [1104, 1000, 0], [1104, 1000, 1], [1106, 1000, 0], [1301, 1001, 0], [1110, 1000, 0], [1100, 1000, 0]]) out.cli.ref.push([cx, cy, fl, H._t1536FloorWalk(cx, cy, fl)]);
    out.cli.blds = [ST, F2, F3, F4, HF, F1].map((b) => JSON.parse(JSON.stringify(b)));   // 서버가 클라에 보내는 그 건물(칸 `walk` 그대로)
  }
  out.walkField = { F1: F1.walk, F3: F3.walk, ST: ST.walk, HF: HF.walk };
  out.sentAll = notes.filter((m) => m.type === 't1536_walk').length;
  out.dayMs = DAYMS;
  process.stdout.write('@@' + JSON.stringify(out) + '\n'); process.exit(0);
}

// ── ㉰ 마을 · econ 아이 ─────────────────────────────────────────────────────────
function vilChild(bait) {
  Object.assign(process.env, { T1438_DECAY: '1', T1454_SLOW: '1', T1536_DECAY_REST: '2' });
  baitHook(bait);
  const _l = console.log; console.log = () => {};
  const SV = require(VFILE), T = SV.__t1536, L = require(path.join(ROOT, 'server', 'village-layout.js'));
  const H = (roof, frame, cx) => ({ cx: cx || 1, cy: 1, _dk: { t: 0, v: { roof, frame } } });
  const vil = { econ: {}, _houseCells: [H(1, 1, 1), H(0.5, 0.8, 9), H(0, 1, 17)] };
  const beds = T.beds(vil, 0);
  T.day(vil);
  //   부호 · 이어짐 — 한 집의 지붕 · 뼈대를 0 → 1 로 훑는다
  let monoR = true, monoF = true, jump = 0, pr = null, pf = null;
  for (let i = 0; i <= 1000; i++) {
    const x = i / 1000;
    const r = T.beds({ _houseCells: [H(x, 0.7)] }, 0), f = T.beds({ _houseCells: [H(0.7, x)] }, 0);
    if (pr != null) { if (!(r >= pr)) monoR = false; if (!(f >= pf)) monoF = false; jump = Math.max(jump, Math.abs(r - pr), Math.abs(f - pf)); }
    pr = r; pf = f;
  }
  //   ③b T958 마을 방아쇠 — 낡은 집 스무 채(지붕 1 · 뼈대 0.9) · 주거 = 지은 침상(낡은 몫) · 그날 올리고 싶은 몫 6
  const worn = { econ: {}, _houseCells: Array.from({ length: 20 }, (_, i) => H(1, 0.9, 1 + i * 8)) };
  const bw = T.beds(worn, 0), per = L.HOUSE_CAP_PER_FLOOR;
  const trig = { eff: L.houseSiteWant(Math.floor(bw), bw + 6, bw / per, 0), count: L.houseSiteWant(Math.floor(bw), bw + 6, worn._houseCells.length, 0), bw };
  const src = fs.readFileSync(VFILE, 'utf8');
  const out = { on: SV.T1536_REST, beds, mapBeds: vil.econ._mapBeds, mark: vil.econ._t1536, monoR, monoF, jump, per, trig, tied: T.tied(vil),
    wantLine: /houseSiteWant\(vil\.econ\.npcs\.length, [^\n]*\(T1536_REST && _t1536Tied\(vil\)\) \? _t1536Beds\(vil\) \/ _lifeVL\(\)\.HOUSE_CAP_PER_FLOOR : vil\._houseCells\.length, vil\._site \? 1 : 0\)/.test(src),
    t315Line: /if \(T315_MAPBEDS\) vil\.econ\._mapBeds = _mapBedsOf\(vil\);\n[\s\S]*?_t1438VilDay\(vil\);[^\n]*\n  if \(T1536_REST\) _t1536Day\(vil\);/.test(src) };   // T315 칸 수 줄 뒤 · 낡음 손질 뒤에 덮는다
  console.log = _l; process.stdout.write('@@' + JSON.stringify(out) + '\n'); process.exit(0);
}
function econChild(t400, bait) {
  Object.assign(process.env, { T1074_FOOD_DEBT: '0', T858_NO_SHIELD: '0' });   // 굶주림 길 밖(T1054 하네스와 같은 판 세계)
  if (t400) process.env.T400_BUILD_ACT = '1'; else delete process.env.T400_BUILD_ACT;
  baitHook(bait);
  const _l = console.log; console.log = () => {};
  const econ = require(EFILE);
  if (econ.setSeed) econ.setSeed(1);
  const lp = { fertility: 1.2, arable: 1, water: 0.8, wood: 0, game: 0.74, stone: 1.0, ore: 0.1, size: 400, baseSize: 400, woodSustain: 0, fishSustain: null, forageSustain: 9.87, marginalQ: 0.497, coastal: false };
  //   곳간 통나무가 집 줄로만 움직이게(T1054 하네스 그 판): 숲 0 · 땔감은 잔가지 · 원석 비움 · 출생은 침상 칸으로 막는다(주거 = 목표 그대로 — 새 집 0)
  const mk = (pop, housing, beds, wood, mark, plan) => {
    const v = econ.createVillage({ ...lp, name: '시험마을', initialPop: pop });
    v.housing = housing; v.storage.wood = wood; v.storage.food = 50000; v.storage.twig = 1e6;
    for (const k of Object.keys(v.storage)) if (/^ore_/.test(k)) v.storage[k] = 0;
    v._mapBeds = beds; if (mark) v._t1536 = mark; if (t400) v._t400Live = true; if (plan != null) v._t958Plan = plan;
    return v;
  };
  const run = (v, days) => { const hs = [], w = []; for (let d = 1; d <= days; d++) { econ.tickVillage(v, d); hs.push(+v.housing.toFixed(9)); w.push(+(v.storage.wood || 0).toFixed(9)); } return { hs, w, n: v.npcs.length, plan: v._t958Plan === undefined ? null : +v._t958Plan.toFixed(9) }; };
  const S = econ.T1536_STEP;
  const out = { step: S, D: econ.HOUSE_DECAY, t400: !!t400 };
  if (!t400) { out.a0 = run(mk(20, 23, 20, 0, S), 30); out.b0 = run(mk(20, 23, 20, 0, 0), 30); out.link = run(mk(20, 23, 20, 100, S), 30); out.nolink = run(mk(20, 23, 20, 100, 0), 30); }   // a0 · b0 = 곳간 통나무 0(다시 채움 없음 — 닳음이 그대로 보인다)
  else { out.link = run(mk(20, 23, 18, 100, S, 30), 1); out.nolink = run(mk(20, 23, 18, 100, 0, 30), 1); }
  console.log = _l; process.stdout.write('@@' + JSON.stringify(out) + '\n'); process.exit(0);
}
if (process.argv[2] === '--zone') return zoneChild(process.argv[4] || 'on', process.argv[3], +process.argv[5] || 0);
if (process.argv[2] === '--pure') return pureChild(process.argv[3]);
if (process.argv[2] === '--vil') return vilChild(process.argv[3]);
if (process.argv[2] === '--econ') return econChild(process.argv[4] === 't400', process.argv[3]);

// ── 부모 ───────────────────────────────────────────────────────────────────────
let pass = 0, fail = 0;
const ok = (c, name, info) => { if (c) pass++; else fail++; console.log(`${c ? '  ✓' : '  ✗'} ${name}${info ? ' — ' + info : ''}`); };
const run = (args, env) => {
  const r = spawnSync(process.execPath, ['--experimental-sqlite', __filename, ...args], { cwd: ROOT, encoding: 'utf8', timeout: 300000, maxBuffer: 64 << 20,
    env: Object.assign({}, process.env, { T1438_DECAY: '', T1454_SLOW: '', T1438_DECAY_SET: '', T1536_DECAY_REST: '', T400_BUILD_ACT: '', T1565_FIRE_FUEL: '0' }, env || {}) });   // ★[T2096] 땔감 켬(`T1565`)이면 내 움집 화덕이 공짜 불이 아니라 시설에서 빠진다 — 이 판은 화덕(T1066) 몫을 재니 땔감 끔으로 돈다
  const line = (r.stdout || '').split('\n').find((l) => l.startsWith('@@'));
  if (!line) return { err: `rc ${r.status} · ${String(r.stderr || '').slice(-800)}` };
  return JSON.parse(line.slice(2));
};
const near = (a, b, e) => Number.isFinite(a) && Number.isFinite(b) && Math.abs(a - b) <= (e == null ? 1e-9 : e);
const fx = (v) => (v == null ? '∞' : +(+v).toFixed(4));

console.log('[㉮ 셈 — decay.js]');
const P0 = run(['--pure', '-'], { T1438_DECAY: '1', T1454_SLOW: '1', T1536_DECAY_REST: '2' });
const pureWalk = (p) => !!p && !p.err && p.w && near(p.w[0], 1) && near(p.w[1], 0.6) && near(p.w[2], 0.4) && near(p.w[4], 0.2) && near(p.w[5], 0.2) && near(p.w[6], 1) && near(p.w[3], wCard(1e-12));
const pureCont = (p) => !!p && !p.err && p.z && near(p.z.w0, p.z.w1, 1e-9) && near(p.z.m0, p.z.m1, 1e-9) && p.jumpW <= 0.8 * 1e-4 + 1e-12 && p.jumpM <= 20 * 1e-4 + 1e-9 && p.monoW && p.monoM;
ok(pureWalk(P0), '①a 걸음 배율 = 1 ÷ m(x) — 새것 1 · 절반 0.6 · ¼ 0.4 · 0 · 음수 = 0.2(다 낡으면 5배 느림) · 1 넘음 = 1', P0 && P0.w ? JSON.stringify(P0.w.map(fx)) : JSON.stringify(P0));
ok(!!P0 && P0.m && near(P0.m[0], 1) && near(P0.m[1], mCard(0.5)) && near(P0.m[4], 5) && near(P0.m[5], 5) && P0.m[4] !== null,
  '①b 화덕 배수 = m(지붕) — 1 · 1.67 · 0 = 5(고장 아님 · 비 맞는 불)', P0 && P0.m ? JSON.stringify(P0.m.map(fx)) : '-');
ok(pureCont(P0), '①a′ 이어짐 · 부호 — 0 과 0 바로 위가 같은 값(걸음 · 화덕) · 0 → 1 훑기(1만 칸)에서 걸음은 늘기만 · 화덕 배수는 줄기만 · 한 칸 차이 ≤ 기울기 × 칸(튀는 자리 0)',
  P0 && P0.z ? `걸음 0 ${fx(P0.z.w0)} · 0⁺ ${fx(P0.z.w1)} · 화덕 0 ${fx(P0.z.m0)} · 0⁺ ${fx(P0.z.m1)} · 최대 한 칸 ${P0.jumpW.toExponential(2)} · ${P0.jumpM.toExponential(2)}` : '-');
const K = [['1', '1', '2', true, 2], ['1', '1', '1', true, 1], ['1', '', '2', false, 0], ['', '1', '2', false, 0], ['1', '1', '3', false, 0], ['1', '1', '', false, 0]].map(([a, b, c, on, st]) => {
  const r = run(['--pure', '-'], { T1438_DECAY: a, T1454_SLOW: b, T1536_DECAY_REST: c }); return { ok: !!r && r.on === on && r.step === st, r: `${a || '-'}${b || '-'}${c || '-'}→${r.on}/${r.step}` };
});
ok(K.every((k) => k.ok), "①c 손잡이 — '1' · '2' 만 켬 · `T1438_DECAY` · `T1454_SLOW` 둘 다 켜져야 선다(그 밖은 끔)", K.map((k) => k.r).join(' · '));

console.log('\n[㉯ 존 켬 — zone.js]');
const Z = run(['--zone', '-', 'on']);
if (Z.err || Z.baitErr) ok(false, '존 켬 아이', Z.err || Z.baitErr);
else {
  const w = Z.walk, x = Z.x;
  ok(Z.on && near(x.F1, 0.5) && near(w.P1, wCard(x.F1)) && near(w.N1, w.P1) && near(w.PB, w.P1) && near(w.P2, 1) && near(w.P0, 1) && near(w.P3a, 1) && near(w.P3b, wCard(x.F3)),
    '②a 바닥 — ½ 남은 바닥에 선 몸 0.6(플레이어 · NPC · 도적 같은 줄) · 새 바닥 1 · 바닥 없는 칸 1 · 위층 바닥은 아래층 몸에 안 닿고 위층 몸엔 닿는다',
    `P1 ${fx(w.P1)} · N1 ${fx(w.N1)} · 도적 ${fx(w.PB)} · 새것 ${fx(w.P2)} · 빈 칸 ${fx(w.P0)} · 위층(아래 몸 ${fx(w.P3a)} · 위 몸 ${fx(w.P3b)})`);
  ok(near(x.ST, 0.25) && near(w.PS, wCard(x.ST)), '②b 계단 — ¼ 남은 계단 칸의 몸 0.4(오르내림과 같은 칸 술어)', `계단 ${fx(x.ST)} → ${fx(w.PS)}`);
  ok(Z.day.f4X === 0 && Z.day.f4Dmg && near(Z.day.f4W, 0.2) && near(wCard(1e-9), Z.day.f4W, 1e-9),
    '②c 0 — 부서짐 표지는 T1438 그대로 · 걸음은 0.2(0 바로 위와 이어진다 — 못 지나감 0 · 새 규칙 0)', `몫 ${Z.day.f4X} · 표지 ${Z.day.f4Dmg} · 걸음 ${fx(Z.day.f4W)}`);
  ok(x.HF === null && near(w.PH, 1) && Z.walkField.HF === undefined, '②d 움집 바닥(태그 hut — 땅 · 그 집의 몸)은 안 느려진다 · 칸도 안 싣는다', `걸음 ${fx(w.PH)}`);
  const mv = Z.move;
  ok(near(mv.worn.v / mv.fresh.v, w.P1, 1e-9) && near(mv.worn.px / mv.fresh.px, w.P1, 1e-6) && near(mv.npcMul, w.P1),
    '②e 몸이 실제로 느려진다 — 공유 적분기(`move-model.stepMove`)에 그 배율을 넣은 4초 걸음 = 0.6배(빠르기 · 거리) · NPC 걸음 배율도 같은 수',
    `거리 ${mv.fresh.px.toFixed(2)} → ${mv.worn.px.toFixed(2)}px · 빠르기 ${mv.fresh.v.toFixed(3)} → ${mv.worn.v.toFixed(3)}`);
  const fz = Z.fix, sST = fz.sent.find((s) => s.id === 'ST'), sF1 = fz.sent.find((s) => s.id === 'F1');
  ok(near(fz.stX, 0.5) && near(fz.stW, wCard(0.5)) && near(fz.f1X, 1) && near(fz.f1W, 1) && near(fz.npcW, 1) && fz.plank[0] === 0 && fz.plank[1] === 0 && !!sST && near(sST.walk, fz.stW) && !!sF1 && near(sF1.walk, 1),
    '②f 고친다 — 계단에 판자 하나(¼ → ½) = 걸음 0.4 → 0.6 · 바닥에 판자 하나 = 1 · 그 자리에서(하루를 안 기다린다) · `t1536_walk` 알림이 같은 수 · 같은 칸 NPC 도 1',
    `계단 ${fx(fz.stX)} → ${fx(fz.stW)} · 바닥 ${fx(fz.f1X)} → ${fx(fz.f1W)} · 알림 ${JSON.stringify(fz.sent)}`);
  ok(near(Z.day.f2X, 1 - 400 / (15 * 365), 1e-6) && near(Z.day.f2W, wCard(Z.day.f2X)) && near(Z.day.f2Field, Z.day.f2W) && Z.day.gen[1] > Z.day.gen[0],
    '②g 날이 간다 — 새 바닥이 400날 뒤 0.927 → 걸음 0.942(하루 조각이 다시 읽어 칸 `walk` · 세대 +) · 걸음 칸 기억이 새 값을 낸다', `몫 ${fx(Z.day.f2X)} · 걸음 ${fx(Z.day.f2W)} · 세대 ${Z.day.gen.join(' → ')}`);
  const h = Z.hearth;
  ok(h.n >= 1 && h.s1 && near(h.s1.mult, 1) && near(h.s5.mult, mCard(0.5)) && h.s5.roof === true && near(h.s0.mult, 5) && !h.s0.broken && h.ms1 === h.base && h.ms5 === Math.round(h.base * mCard(0.5)) && h.ok0 && h.ms0 === h.base * 5
    && near(h.art, mCard(0.5), 1e-9) && near(h.art0, 5) && h.panel && h.panel.roof === 1 && near(h.panel.mult, mCard(0.5), 1e-3),
    '②h 움집 화덕 — 요리 시간 × m(지붕): 지붕 1 = 20초 · ½ = 33초 · 0 = 100초(고장 아님 · 대기열이 받는다) · 마을 장인 몸 같은 배수 · 제작 창 머리 "지붕"',
    `화덕 ${h.n} · ${h.ms1} · ${h.ms5} · ${h.ms0}ms · 장인 ${fx(h.art)} · ${fx(h.art0)} · 창 ${JSON.stringify(h.panel)}`);
}

console.log('\n[㉰ 집 칸 이음줄 — villages.js · econ]');
const V = run(['--vil', '-']);
if (V.err || V.baitErr) ok(false, '마을 아이', V.err || V.baitErr);
else {
  ok(V.on && near(V.beds, 6 * 1 + 6 * 0.5 * 0.8 + 0) && near(V.mapBeds, V.beds) && V.mark === 2 && V.per === 6 && V.monoR && V.monoF && V.jump <= 6 * 1e-3 + 1e-9 && V.t315Line,
    '③a 지은 침상 = 집마다 침상 6 × 뼈대 × 지붕의 합(새것 6 + ½ · 0.8 → 2.4 + 지붕 0 → 0 = 8.4) · 지붕 · 뼈대가 늘면 는다 · 이어진다 · 날마다 econ 칸 · 표지(T315 칸 수 줄 뒤 · 그날 손질 뒤에 덮는다)',
    `침상 ${fx(V.beds)} · econ ${fx(V.mapBeds)} · 표지 ${V.mark} · 한 칸 ${V.jump.toExponential(2)}`);
  ok(V.trig.eff === true && V.trig.count === false && V.wantLine && V.tied === false,
    '③b T958 마을(주거가 지은 침상에 묶인 마을)은 지은 층도 같은 몫 — 낡은 집 스무 채(뼈대 0.9 · 침상 108)에서 방아쇠가 선다 · 칸 수(20)로 견주면 안 선다 · 집 행위 끔 마을은 칸 수 그대로',
    `몫 견줌 ${V.trig.eff} · 칸 수 견줌 ${V.trig.count} · 묶임 ${V.tied}`);
}
const EC = {}; for (const [k, s] of [['off', ''], ['l1', '1'], ['l2', '2']]) { EC[k] = run(['--econ', '-', 'p'], { T1536_DECAY_REST: s }); EC[k + 't'] = run(['--econ', '-', 't400'], { T1536_DECAY_REST: s }); }
const eErr = Object.entries(EC).find(([, r]) => r.err || r.baitErr);
if (eErr) ok(false, 'econ 아이 ' + eErr[0], eErr[1].err || eErr[1].baitErr);
else {
  const flat = (a) => a.every((v) => near(v, a[0], 1e-12));
  const same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
  const used = (r) => 100 - r.w[r.w.length - 1];
  const D0 = EC.off.D, want = 23 * Math.pow(1 - D0, 30);
  ok(EC.l2.step === 2 && EC.l1.step === 1 && EC.off.step === 0 && flat(EC.l2.a0.hs) && near(EC.l2.a0.hs[0], 23) && near(EC.off.a0.hs[29], want, 1e-9) && same(EC.l1.a0.hs, EC.off.a0.hs) && same(EC.l2.b0.hs, EC.off.a0.hs),
    "④a '2' = 추상 노후 걷음 — 표지가 선 마을의 주거는 30날 그대로(23 · 곳간 통나무 0 이라 다시 채움 없음) · '1' 과 끔은 하루 0.15 % 닳는다(같은 값) · 표지 없는 마을은 '2' 에서도 끔과 같다(이음줄이 먼저)",
    `30날 주거 끔 ${fx(EC.off.a0.hs[29])}(= 23 × 0.9985³⁰ ${fx(want)}) · '1' ${fx(EC.l1.a0.hs[29])} · '2' ${fx(EC.l2.a0.hs[29])} · '2' 표지 없음 ${fx(EC.l2.b0.hs[29])}`);
  ok(near(used(EC.l2.link), 0, 1e-12) && used(EC.off.link) > 0.5 && near(used(EC.l1.link), used(EC.off.link), 1e-12) && near(used(EC.l2.nolink), used(EC.off.link), 1e-12),
    '④b 걷은 통나무를 다른 수로 메우지 않는다 — \'2\' 의 집 줄 통나무 0(30날) · 끔 · \'1\' · 표지 없는 마을은 닳은 몫을 통나무로 다시 채운다(자명 통과 금지)', `'2' ${used(EC.l2.link)} · 끔 ${used(EC.off.link).toFixed(4)} · '1' ${used(EC.l1.link).toFixed(4)} · '2' 표지 없음 ${used(EC.l2.nolink).toFixed(4)}`);
  const t1 = EC.l1t.link, t2 = EC.l2t.link, t0 = EC.offt.link, D = EC.offt.D;
  ok(EC.offt.t400 && near(t1.hs[0], 18) && near(t2.hs[0], 18) && near(t0.hs[0], 23 * (1 - D), 1e-9) && near(t2.plan, 30) && near(t1.plan, 30 * (1 - D), 1e-9) && near(t0.plan, 30 * (1 - D), 1e-9),
    "④c T958 마을(집 행위) — 주거를 낡은 침상(18) 밑으로 내린다('1' · '2') · '2' 면 계획 주거도 안 닳는다(30) · 끔은 종전(내리지 않음 22.97 · 계획 29.955)",
    `주거 끔 ${t0.hs[0]} · '1' ${t1.hs[0]} · '2' ${t2.hs[0]} · 계획 끔 ${t0.plan} · '1' ${t1.plan} · '2' ${t2.plan}`);
}

console.log('\n[㉱ 존 끔 — T1536_DECAY_REST 없음 · 낡음 · 느려짐 켬]');
const O = run(['--zone', '-', 'off']);
if (O.err || O.baitErr) ok(false, '존 끔 아이', O.err || O.baitErr);
else {
  const w = O.walk;
  ok(!O.on && Object.values(w).every((v) => v === 1) && O.fix.stW === 1 && O.fix.f1W === 1 && O.day.f2W === 1 && O.day.f4W === 1 && O.sentAll === 0
    && O.walkField.F1 === undefined && O.walkField.ST === undefined && O.walkField.F3 === undefined && O.hearth.s5 && O.hearth.s5.mult === 1 && O.hearth.ms5 === O.hearth.base && O.hearth.s0.mult === 1 && O.hearth.panel && O.hearth.panel.roof === undefined,
    '⑤ 끔 — 종전: 낡은 바닥 · 계단도 걸음 1 · 고쳐도 · 날이 가도 1 · 칸 `walk` 0 · 알림 0 · 화덕 1배(지붕 ½ · 0) · 창 머리에 "지붕" 칸 없음',
    `걸음 ${JSON.stringify(Object.values(w))} · 알림 ${O.sentAll} · 화덕 ${O.hearth.ms5}`);
}

console.log('\n[㉲ 단위 — 하루 길이 · 체력 단위]');
const U = run(['--zone', '-', 'on', '250']);
if (U.err || U.baitErr || Z.err) ok(false, '존 켬(하루 250ms) 아이', U.err || U.baitErr || Z.err);
else {
  ok(U.dayMs !== Z.dayMs && near(U.day.f2X, Z.day.f2X, 1e-12) && near(U.day.f2W, Z.day.f2W, 1e-12) && near(U.walk.P1, Z.walk.P1, 1e-12) && U.hearth.ms5 === Z.hearth.ms5,
    '⑥a 하루 길이를 바꿔도(판 자 ↔ 운영 24분) 같은 날수면 같은 몫 · 같은 걸음 · 같은 요리 시간', `하루 ${Z.dayMs} ↔ ${U.dayMs}ms · 400날 걸음 ${fx(Z.day.f2W)} ↔ ${fx(U.day.f2W)}`);
  ok(Z.max.floor !== Z.max.stair && near(Z.fix.stW, wCard(0.5)) && near(Z.walk.P1, wCard(0.5)) && near(Z.fix.stW, Z.walk.P1),
    '⑥b 체력 단위가 달라도(바닥 40 · 계단 60) 같은 몫(½)이면 같은 걸음 0.6', `최대 ${Z.max.floor} · ${Z.max.stair}`);
}

console.log('\n[㉳ 서버 · 클라 — 같은 칸 같은 수]');
const grab = (s, name) => { const i = s.indexOf('  function ' + name + '('); if (i < 0) return ''; let d = 0; const j = s.indexOf('{', i); for (let k = j; k < s.length; k++) { if (s[k] === '{') d++; else if (s[k] === '}' && --d === 0) return s.slice(i, k + 1); } return ''; };
const cliRun = (src, blds) => {
  const fn = new Function('CL_BUILDING_SIZE', 'conns', 'zonesMeta', `let clStairCacheBuildAt = 0; const clStairCellCache = new Map(); const clT1536Floor = new Map(); const performance = { now: () => 1e9 }; let myFloor = 0;
    ${grab(src, 'clDirVec')}\n${grab(src, 'clRebuildStairCellCache')}\n${grab(src, 'clFindStairForCell')}\n${grab(src, 't1536WalkMultAt')}
    return (x, y, fl) => { myFloor = fl; return t1536WalkMultAt(x, y); };`);
  const c = { meta: { worldOffsetX: 0, worldOffsetY: 0 }, buildings: new Map(blds.map((b) => [b.id, b])) };
  return fn(32, new Map([['hanbando', c]]), {});
};
const cliCheck = (src) => {
  if (!Z.cli) return { ok: false, why: '서버 답 없음' };
  try { const at = cliRun(src, Z.cli.blds); const rows = Z.cli.ref.map(([cx, cy, fl, s]) => [cx, cy, fl, s, at(cx * 32 + 9, cy * 32 + 23, fl)]); return { ok: rows.every((r) => r[3] === r[4]), rows }; }
  catch (e) { return { ok: false, why: String(e.message).slice(0, 120) }; }
};
const CSRC = fs.readFileSync(CFILE, 'utf8');
const cc = cliCheck(CSRC);
ok(cc.ok && cc.rows.some((r) => r[3] < 1) && cc.rows.some((r) => r[3] === 1), '⑦a 서버 · 클라 같은 답 — 계단 세 칸 · 낡은 바닥 · 위층 바닥(내 층 · 다른 층) · 부서진 바닥 · 움집 바닥 · 빈 칸 · 고친 바닥 열 칸(서버 건물 JSON 그대로)',
  cc.rows ? cc.rows.map((r) => `${r[0]},${r[1]},${r[2]}:${fx(r[3])}/${fx(r[4])}`).join(' ') : cc.why);
const MV = fs.readFileSync(path.join(ROOT, 'public', 'client', '31-m-move.js'), 'utf8'), NET = fs.readFileSync(path.join(ROOT, 'public', 'client', '30-n-net.js'), 'utf8'), ZS = fs.readFileSync(ZFILE, 'utf8');
ok(/t1455WalkMultAt\(myAbsPredicted\.x, myAbsPredicted\.y\) : 1\) \* \(\(typeof t1536WalkMultAt === 'function'\) \? t1536WalkMultAt\(myAbsPredicted\.x, myAbsPredicted\.y\) : 1\)/.test(MV)
  && /msg\.type === 't1536_walk'\) \{[^\n]*\n\s*const b = c\.buildings\.get\(msg\.id\);\n\s*if \(b\) b\.walk = msg\.walk;/.test(NET)
  && /groundMult: _streamWalkMul\(p\)/.test(ZS) && /if \(p\.isNpc\) \{ const _m = \(p\._rdMul \|\| 1\) \* _streamWalkMul\(p\);/.test(ZS)
  && /p\._stMul = st \* br \* _t1536FloorWalk\(cx, cy, p\.floor \|\| 0\);/.test(ZS),
  '⑦b 걸음 예측(클라) = 개울 × 다리 × 바닥 · 계단(서버와 같은 차례의 곱) · `t1536_walk` 를 받아 칸에 싣는다 · 서버 이동 두 줄(플레이어 이동 모델 · NPC 걸음)이 그 걸음 배율 한 자리를 곱한다');

console.log('\n[미끼 — 바꾼 자리 하나 · 빨강 줄]');
const B = (name, args, env, red) => {
  const n = (() => { const b = BAITS[name]; let src = ''; try { src = fs.readFileSync(b.file, 'utf8'); } catch (e) { return 0; } return LB.count(src, b.at[0]); })();
  const r = args ? run(args, env) : null;
  let isRed = false, why = '';
  try { isRed = !(r && (r.err || r.baitErr)) && red(r); why = r ? (r.err || r.baitErr || '') : ''; } catch (e) { why = e.message; }
  return { n, red: n === 1 && isRed, why: why ? ' · ' + String(why).slice(0, 200) : '' };
};
let b;
b = B('roof0', ['--vil', 'roof0'], {}, (r) => !near(r.beds, 8.4)); ok(b.red, '미끼 지붕 0 인 집이 침상을 주는 사본 → ③a 빨강', `바꾼 자리 ${b.n}${b.why}`);
b = B('twoA', ['--econ', 'twoA', 'p'], { T1536_DECAY_REST: '2' }, (r) => !r.a0.hs.every((v) => near(v, 23, 1e-12))); ok(b.red, '미끼 두 장부가 같이 닳는 사본 ①(주거가 추상 노후로 또 닳는다) → ④a 빨강', `바꾼 자리 ${b.n}${b.why}`);
b = B('twoB', ['--econ', 'twoB', 't400'], { T1536_DECAY_REST: '2' }, (r) => !near(r.link.plan, 30)); ok(b.red, '미끼 두 장부가 같이 닳는 사본 ②(계획 주거가 추상 노후로 닳는다) → ④c 빨강', `바꾼 자리 ${b.n}${b.why}`);
b = B('refill', ['--econ', 'refill', 'p'], { T1536_DECAY_REST: '2' }, (r) => (100 - r.link.w[r.link.w.length - 1]) > 0); ok(b.red, '미끼 걷은 통나무를 다른 수로 메우는 사본 → ④b 빨강', `바꾼 자리 ${b.n}${b.why}`);
b = B('floorFast', ['--zone', 'floorFast', 'on'], {}, (r) => near(r.walk.P1, 1)); ok(b.red, '미끼 낡은 바닥이 그대로 빠른 사본 → ②a 빨강', `바꾼 자리 ${b.n}${b.why}`);
b = B('offDiff', ['--zone', 'offDiff', 'off'], {}, (r) => !Object.values(r.walk).every((v) => v === 1)); ok(b.red, '미끼 끔에서 한 칸이라도 다른 사본(낡음만 켜도 바닥이 걸음을 늦춘다) → ⑤ 빨강', `바꾼 자리 ${b.n}${b.why}`);
b = B('hearth', ['--zone', 'hearth', 'on'], {}, (r) => r.hearth.ms5 === r.hearth.base); ok(b.red, '미끼 화덕이 지붕을 안 읽는 사본(= 종전 1배) → ②h 빨강', `바꾼 자리 ${b.n}${b.why}`);
b = B('zero', ['--pure', 'zero'], { T1438_DECAY: '1', T1454_SLOW: '1', T1536_DECAY_REST: '2' }, (r) => !pureCont(r) || !pureWalk(r)); ok(b.red, '미끼 0 에서 고장 사본(걸음 0 · 화덕 ∞ — 0 바로 위에서 튄다) → ①a · ①a′ 빨강', `바꾼 자리 ${b.n}${b.why}`);
b = B('client', null, null, () => !cliCheck(CSRC.replace(BAITS.client.at[0], BAITS.client.at[1])).ok); ok(b.red, '미끼 클라만 다른 사본(클라가 계단을 그대로 걷는다) → ⑦a 빨강', `바꾼 자리 ${b.n}${b.why}`);

console.log(`\n결과: ${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);

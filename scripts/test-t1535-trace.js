// @regress
// @bait 10
// === scripts/test-t1535-trace.js — T1535 아무도 못 본 해코지는 흔적으로만 안다(★재민 판정 97 가 · 손잡이 `T1447_PERSON_GRUDGE` 안 · 끔 = 바이트 같음) ==================
// 운영 함수 그대로(사본 0) · 날짜 · 벽시계 0(날 = 꾸민 세계 날 `world.day`). 정본 = 카드 `지시/지시_T1535.md` "정해진 것" 1 ~ 4.
//   ㉮ 존 아이(zone.js 그대로 · ENABLE_VILLAGES=0 · 꾸민 마을 셋 · 켬):
//      ①  못 본 해코지(깬 몸이 AOI 밖) — 원한 0 · 이름 0 · 자국에 표지(덤불 · 나무 = 벤 장부의 그 날 · 바위 = 깎인 hp · 벽 = 친 앞 성한 몫 · 밭 칸)
//      ②  아무 몸도 안 보면 소식 0 — 훑어도 표지 그대로 · 마을 쪽 줄 0
//      ③  깬 몸이 볼 수 있는 거리 안에 들면 마을이 안다 — 한 흔적에 한 번(다시 훑어도 0) · 종류 · 이름 · 자리가 마을 쪽으로 간다 · 원한은 여전히 0
//      ④  침상에 누운 몸(자는 `취침`)은 못 본다 — 곁에서 해코지해도 원한 0(못 본 것) · 훑어도 0 · 깨어 나오면 그때 본다
//      ⑤  제 마을 사람이 한 것은 표지 0(사람이 세운 마을의 구성원 · NPC 마을 소속 둘 다)
//      ⑥  본 사람이 있는 해코지 — 원한 > 0 · 표지 0 · 앞서 몰래 한 같은 자국의 표지는 지운다(두 번 0 · 소급 0)
//      ⑦  자국이 사라지면 아무도 모른다 — 덤불이 다시 열림(한 해 뒤) · 벽을 고침 · 깎인 바위는 그대로(다시 안 난다)
//      ⑧  자국이 안 남는 것(심은 나무 — 베면 행째 지워진다)은 표지 0 · 영토 밖도 0
//      ⑨  플레이어 마을 — 그 줄이 선 날 촌장 · 구성원(접속한 사람)에게 하십시오체 한 줄 · 남에게 0
//   ㉯ 마을 · 장부 아이(villages.js · events.js 그대로):
//      ⑩  같은 날 같은 것은 한 줄 — 나무 셋(두 쪽) + 바위 하나 → 줄 둘 · 쪽은 방위말 정본 · 수는 안 읊는다(하나 · 여럿)
//      ⑪  장부 사건 `TRACE`(일 유형) — 마을 소식(제 마을은 그날) · 이웃 마을은 소문 도달 날 뒤(T7 그대로) · 제 연표에 다섯 필드 줄 · 촌장 하게체 · 화면 하십시오체 · 숫자 0 · 사람 이름 0
//      ⑬  종류마다 제 줄 — 영토 안에서 거둘 수 있는 자연물 종류(자연물 hp 표 · 군락 표 — 물웅덩이 뺌 · 묘목 = 나무) + 밭 · 건물이 다 제 문장(뭉뚱그린 "우리 마을 것" 0 · 하나 ≠ 여럿)
//      ⑭  붐비는 날 — 이웃 마을 일(집 아홉 채) 소문이 같은 날 들어와도 제 흔적 줄이 소식 여덟 줄 안(같은 날 · 같은 무게면 제 흔적 먼저 · 이웃 일은 그 뒤 그대로)
//   ㉰ 끔(존 · 마을):
//      ⑫  손잡이 끔 — 표지 0 · 훑기 0 · 마을 쪽 줄 0 · 장부에 넘기는 그날 일 = 종전 다섯 칸(흔적 칸 없음) · 촌장 알림 0
//   미끼 열(파일 안 · 바꾼 자리 꼭 한 번 · 빨강 줄 단언) — 카드 할 일 4 의 다섯 + 자는 몸 · 자국 사라짐 · 자국 없는 것 · 쪽마다 줄 · 붐비는 날 밀림.
// 실행: node scripts/test-t1535-trace.js
'use strict';
if (require.main === module) require('./lib-port').noCentral();
const path = require('path');
const { spawnSync } = require('child_process');
const LB = require('./lib-bait');
const ROOT = path.join(__dirname, '..');
const ZFILE = path.join(ROOT, 'server', 'zone.js'), VFILE = path.join(ROOT, 'server', 'villages.js'), EFILE = path.join(ROOT, 'server', 'events.js');
const W = require(path.join(ROOT, 'sim', 'war-core'));
const BAITS = {
  grudge: { file: ZFILE, at: ['{ _t1447Z.unseen++; _t1535Mark(vil, x, y, opt && opt.tr); return 0; }', '{ _t1447Z.unseen++; _t1535Mark(vil, x, y, opt && opt.tr); }   /* 미끼 — 못 본 해코지도 원한으로 쌓인다 */'] },
  nobody: { file: ZFILE, at: ['    if (!_t1447Witness(m.vid, m.x, m.y, true)) continue;', '    if (false) continue;   // 미끼 — 아무 몸도 안 봤는데 마을이 안다'] },
  own: { file: ZFILE, at: ['  if (player.member && (player.member.vid | 0) === vil.dbId && (!player.member.zone || player.member.zone === ZONE_ID)) return 0;   // 그 마을 사람', '  // 미끼 — 제 마을 사람이 거둔 것에도 표지'] },
  daily: { file: ZFILE, at: ['    _t1535M.delete(m.k); _t1535Z.seen++;', '    _t1535Z.seen++;   // 미끼 — 본 뒤에도 표지가 남아 같은 흔적에 날마다 소식'] },
  offdiff: { file: VFILE, at: ['    ...(T1447_GRUDGE ? { traces: _tracesToday() } : {}) };', '    traces: _tracesToday() };   // 미끼 — 끔에서도 흔적 칸'] },
  abed: { file: ZFILE, at: ['p.hp > 0 && !p.isDown && !_t1535Abed(p) && Math.hypot', 'p.hp > 0 && !p.isDown && Math.hypot'] },
  alive: { file: ZFILE, at: ['    if (!vil || !vil.econ || !_t1535Alive(m)) { _t1535M.delete(m.k); _t1535Z.gone++; continue; }', '    if (!vil || !vil.econ) { _t1535M.delete(m.k); _t1535Z.gone++; continue; }   // 미끼 — 자국이 사라져도 안다'] },
  planted: { file: ZFILE, at: ['  if (r.hp <= 0) return { none: true };', '  // 미끼 — 행째 지워지는 것에도 표지'] },
  crowd: { file: EFILE, at: ['    out.sort((a, b) => (b.heard - a.heard) || heavier(a.ev, b.ev) || (ownTrace(b) - ownTrace(a)));', '    out.sort((a, b) => (b.heard - a.heard) || heavier(a.ev, b.ev));   // 미끼 — 같은 날 같은 무게면 들어온 차례(이웃 소문에 밀린다)'] },
  split: { file: VFILE, at: ["  const key = vil.dbId + '|' + o.kind + '|' + (o.nm || '');", "  const key = vil.dbId + '|' + o.kind + '|' + (o.nm || '') + '|' + dir;   // 미끼 — 쪽마다 줄"] },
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
const FAKE_PRICE = { food: 2, wood: 1, stone: 0.5, fruit: 1, wheat: 1.5 };
const fakeE2 = { shadowPricesOf: (e, keys) => { const o = {}; for (const k of keys) o[k] = FAKE_PRICE[k] || 0; return o; }, computeShadowPrices: () => Object.assign({}, FAKE_PRICE) };
const quiet = () => { const _log = console.log; console.log = () => {}; console.warn = () => {}; console.error = () => {}; return () => { console.log = _log; }; };
const fail = (e) => { process.stdout.write('@@' + JSON.stringify({ err: String(e && e.stack).slice(0, 900) }) + '\n'); process.exit(4); };

// ── ㉮ · ㉰ 존 아이 ───────────────────────────────────────────────────────────
function zoneChild(bait, mode) {
  const TMP = require('./lib-tmp').file('t1535z', '.db');
  Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(require('./lib-port').port(39880)), DB_PATH: TMP,
    ENABLE_VILLAGES: '0', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0', T1065_TOOL_GATE: '0', T1447_VALUE: 'shadow' });
  if (mode === 'zoff') process.env.T1447_PERSON_GRUDGE = '0'; else process.env.T1447_PERSON_GRUDGE = '1';
  process.env.T1520_PUNISH_FLOW = '0'; delete process.env.T1438_DECAY;
  baitHook(bait);
  const un = quiet();
  process.on('uncaughtException', fail);
  const Zone = require(ZFILE);
  un();
  const H = Zone.__testBind(), BS = H.BUILDING_SIZE, G = H.Grudge, SV = H.SimVillages, out = { on: !!H.T1447_PERSON_GRUDGE };
  const notes = [];
  const mkP = (id, cx, cy, member) => ({ pid: 'p_' + id, playerId: id, name: '사람' + id, ws: { readyState: 1, send: (s) => { try { const m = JSON.parse(s); m._to = id; notes.push(m); } catch (e) {} } },
    x: cx * BS + BS / 2, y: cy * BS + BS / 2, floor: 0, inventory: {}, vp: 0, hunger: 100, thirst: 100, hp: 100, toolItems: [], tribeId: null, isDown: false, member: member || null });
  const mkVil = (dbId, ccx, ccy, founder) => { const T = new Set(); for (let dy = -20; dy <= 20; dy++) for (let dx = -20; dx <= 20; dx++) T.add((ccx + dx) + ',' + (ccy + dy));
    return { dbId, name: '시험' + dbId, ccx, ccy, _terrSet: T, npcPids: [], _houseCells: [], _granList: [], econ: { name: '시험' + dbId, land: { size: 300, fertility: 0.6, water: 0.3, game: 0.3 }, housing: 30, npcs: Array.from({ length: 30 }, (_, i) => ({ id: i })), storage: { food: 900 }, founder: founder || null } }; };
  const V1 = mkVil(1, 1000, 1000), V2 = mkVil(2, 1300, 1000), V3 = mkVil(3, 1000, 1300, 'chiefC');
  const world = { day: 100 };
  SV.__t1447.setup({ villages: [V1, V2, V3], byDbId: new Map([[1, V1], [2, V2], [3, V3]]), byEcon: new Map([[V1.econ, V1], [V2.econ, V2], [V3.econ, V3]]), econV2: fakeE2, world, zoneId: 'hanbando', warCore: W,
    deps: { players: H.players, npcs: H.npcs, moveSpeed: 64, dayPhaseRatio: 0.7, t1447ClaimIdx: () => H._t1447ClaimIdx(), t1447ChiefSay: (v, t) => H._t1447ChiefSay(v, t), t1535Tell: (v, t) => H._t1535Tell(v, t) } });
  //   그 마을 몸 하나(마을 1) — 처음엔 한가운데서 깨어 있다(AOI 800px = 25칸)
  const body = { pid: 'npc_v1', playerId: null, name: '주민', x: 1000 * BS + BS / 2, y: 1000 * BS + BS / 2, hp: 100, isNpc: true, simVillageId: 1, floor: 0 };
  H.players.set(body.pid, body); H.npcs.add(body.pid);
  const at = (cx, cy) => { body.x = cx * BS + BS / 2; body.y = cy * BS + BS / 2; };
  const S = SV.__t1535;
  const sweep = () => { for (let i = 0; i < H._t1535Hz * 3; i++) H._t1535Sweep(); };   // 틱 셋 바퀴(표지 하나가 1초에 한 번 — 세 번 본다)
  const traces = () => S.traces();
  //   씨 개체(가짜 시드 키 — 벤 장부 · 재생 정본은 그대로) · DB 개체(심은 나무 · 바위)
  let seq = 0;
  const seedEnt = (type, cx, cy) => { const e = { id: 's_t1535_' + (++seq), seedKey: `9${seq}_9${seq}_${seq}`, isSeed: true, type, x: cx * BS + BS / 2, y: cy * BS + BS / 2, hp: 1, maxHp: 1 }; H.resources.set(e.id, e); return e; };
  const dbEnt = (type, cx, cy, hp, planted) => { const e = { id: 'r_t1535_' + (++seq), dbId: 900000 + seq, type, x: cx * BS + BS / 2, y: cy * BS + BS / 2, hp, maxHp: hp }; if (planted) e.plantedDay = 1; H.resources.set(e.id, e); return e; };
  const gather = (P, e) => { H.players.set(P.pid, P); H.gatherResource(P, e); };

  if (mode === 'zoff') {   // ㉰ 끔 — 못 본 거둠 · 벽 · 밭 → 표지 0 · 훑기 0 · 마을 쪽 줄 0 · 그날 일 다섯 칸 · 촌장 알림 0
    at(1000, 1000);
    const P = mkP('oA', 1015, 1000); const b1 = seedEnt('berry_bush', 1015, 1000); gather(P, b1);
    const wall = H._liveBuildRow('wall', 1016 * BS, 1001 * BS, { floor: 0, side: 'N' }, 'npc_simvil_1', '시험1'); H._t1447BldHit(P, wall, 10, 80);
    sweep();
    const ex = S.extra();
    const chief = mkP('chiefC', 1000, 1300, { vid: 3, zone: 'hanbando' }); H.players.set(chief.pid, chief);
    out.off = { marks: H._t1535M.size, Z: Object.assign({}, H._t1535Z), saw: SV.t1535Saw(V1, { kind: 'tree', nm: '', x: 0, y: 0 }), q: S.q().size, keys: Object.keys(ex), tell: H._t1535Tell(V3, '시험 줄'), notes: notes.filter((n) => n.type === 'notice' && /시험 줄/.test(n.text)).length, harm: G.harmOf(V1.econ, 'oA') };
    process.stdout.write('@@' + JSON.stringify(out) + '\n'); process.exit(0);
  }
  if (!out.on) { process.stdout.write('@@' + JSON.stringify(out) + '\n'); process.exit(0); }
  // ① 못 본 해코지 — 몸은 한가운데(1000,1000) · 해코지는 동쪽 끝(1018 — 18칸 = 576px … AOI 안!) → 몸을 북쪽 끝으로 옮겨 놓고(1000, 981 — 37칸 떨어짐)
  at(1000, 981);
  const A = mkP('hA', 1018, 1010);
  const bush = seedEnt('berry_bush', 1018, 1010); gather(A, bush);
  const tree = seedEnt('tree', 1017, 1012); gather(A, tree);
  const rock = dbEnt('rock', 1016, 1014, 10); const r0 = rock.hp; rock.hp = 7; H._t1447LandTake(A, rock.x, rock.y, { stone: 3 }, 'gather', rock, r0);   // 깎인 바위(친 몫은 정본 바위 문이 깎는다 — 여기선 그 뒤의 자리)
  const wall = H._liveBuildRow('wall', 1019 * BS, 1015 * BS, { floor: 0, side: 'N' }, 'npc_simvil_1', '시험1'); H._t1447BldHit(A, wall, 10, 80); wall.data.hp = 70;   // 친 몫(벽 체력은 tryAttack 이 깎는다 — 그 뒤의 자리)
  H._t1238StealApply(A, { t1447: V1, x: 1014 * BS + BS / 2, y: 1016 * BS + BS / 2 }, { wheat: 7 });   // 거둔 밭 칸(마을 작물 표 — 꾸민 마을엔 다시 심은 칸 없음)
  const m1 = [...H._t1535M.values()].filter((m) => m.vid === 1);
  out.a = { harm: G.harmOf(V1.econ, 'hA'), note: !!G.noteOf(V1.econ, 'hA'), marks: m1.map((m) => ({ k: m.k.slice(0, 2), src: m.src, kind: m.kind, nm: m.nm || '', g: m.g, d: m.d, keys: Object.keys(m).sort() })),
    ledger: H.harvestedSeeds.get(bush.seedKey), seenNote: notes.filter((n) => n.type === 'notice' && /보았습니다/.test(n.text)).length };
  // ② 아무 몸도 안 보면 — 훑어도 그대로
  sweep();
  out.b = { marks: H._t1535M.size, q: S.q().size };
  // ③ 깬 몸이 다가온다(동쪽으로 — 흔적 다섯이 다 800px 안) → 마을이 안다 · 한 번
  at(1010, 1010);
  sweep();
  const t1 = traces();
  sweep();
  const t2 = traces();
  out.c = { marks: H._t1535M.size, t1, t2, harm: G.harmOf(V1.econ, 'hA'), Z: Object.assign({}, H._t1535Z) };
  // ④ 자는 몸 — 곁(같은 칸)에서 해코지해도 못 본다 · 훑어도 0 · 깨면 본다
  at(1005, 990); body._lifeAct = '취침';
  const B = mkP('hB', 1006, 990);
  const bush2 = seedEnt('berry_bush', 1006, 990); gather(B, bush2);
  const hB = G.harmOf(V1.econ, 'hB'), mk4 = H._t1535M.has('s:' + bush2.seedKey);
  sweep(); const t4a = traces();
  body._lifeAct = '배회'; sweep(); const t4b = traces();
  out.d = { harm: hB, mark: mk4, asleep: t4a.length, awake: t4b.map((q) => q.kind) };
  // ⑤ 제 마을 사람(NPC 마을 소속 · 사람이 세운 마을의 구성원) — 표지 0
  at(1000, 960);
  const Mm = mkP('mM', 1012, 1003, { vid: 1, zone: 'hanbando' }); const bush3 = seedEnt('berry_bush', 1012, 1003); gather(Mm, bush3);
  const Mc = mkP('mC', 1005, 1305, { vid: 3, zone: 'hanbando' }); const bush4 = seedEnt('berry_bush', 1005, 1305); gather(Mc, bush4);
  out.e = { m1: H._t1535M.has('s:' + bush3.seedKey), m3: H._t1535M.has('s:' + bush4.seedKey), harm: G.harmOf(V1.econ, 'mM') + G.harmOf(V3.econ, 'mC') };
  // ⑥ 본 사람이 있는 해코지 — 원한 > 0 · 표지 0 · 앞서 몰래 깎은 같은 바위의 표지를 지운다
  at(1000, 960);
  const C = mkP('hC', 1011, 995); const rk2 = dbEnt('rock', 1011, 995, 10); const q0 = rk2.hp; rk2.hp = 8; H._t1447LandTake(C, rk2.x, rk2.y, { stone: 2 }, 'gather', rk2, q0);
  const mkBefore = H._t1535M.has('r:' + rk2.id), hBefore = G.harmOf(V1.econ, 'hC');
  at(1011, 996); const q1 = rk2.hp; rk2.hp = 6; H._t1447LandTake(C, rk2.x, rk2.y, { stone: 2 }, 'gather', rk2, q1);   // 이번엔 곁에서 본다
  out.f = { mkBefore, hBefore, mkAfter: H._t1535M.has('r:' + rk2.id), hAfter: G.harmOf(V1.econ, 'hC') };
  // ⑦ 자국이 사라지면 — 덤불(한 해 뒤 다시 열림) · 벽(고침) · 바위(그대로)
  at(1000, 960);
  const D = mkP('hD', 1013, 1012);
  const bush5 = seedEnt('berry_bush', 1013, 1012); gather(D, bush5);
  const wall2 = H._liveBuildRow('wall', 1014 * BS, 1013 * BS, { floor: 0, side: 'N' }, 'npc_simvil_1', '시험1'); H._t1447BldHit(D, wall2, 10, 80); wall2.data.hp = 70;
  const rk3 = dbEnt('rock', 1012, 1013, 10); const s0 = rk3.hp; rk3.hp = 9; H._t1447LandTake(D, rk3.x, rk3.y, { stone: 1 }, 'gather', rk3, s0);
  const before7 = ['s:' + bush5.seedKey, 'b:' + wall2.id, 'r:' + rk3.id].map((k) => H._t1535M.has(k));
  const yd = require(EFILE).yearDaysOf ? require(EFILE).yearDaysOf() : 365;
  world.day += yd + 1;   // 한 해가 넘었다 — 덤불은 다시 열렸다(재생 정본 `regrowStageOf`)
  wall2.data.hp = 80;    // 마을이 벽을 고쳤다(친 앞만큼)
  sweep();
  const gone7 = ['s:' + bush5.seedKey, 'b:' + wall2.id, 'r:' + rk3.id].map((k) => H._t1535M.has(k));
  at(1012, 1012); sweep(); const t7 = traces();
  out.g = { before7, gone7, t7: t7.map((q) => q.kind + ':' + q.n), stage: H.regrowStageOf('berry_bush', yd + 1, null) };
  // ⑧ 심은 나무(DB 개체 — 베면 행째 지워진다) · 영토 밖 — 표지 0
  at(1000, 960);
  const E = mkP('hE', 1012, 1004); const pt = dbEnt('tree', 1012, 1004, 1, true); const none0 = H._t1535Z.none; gather(E, pt);
  const Fo = mkP('hF', 1040, 1000); const wild = seedEnt('berry_bush', 1040, 1000); gather(Fo, wild);   // 영토(±20) 밖
  out.h = { planted: H._t1535M.has('r:' + pt.id), none: H._t1535Z.none - none0, wild: H._t1535M.has('s:' + wild.seedKey), wildLedger: H.harvestedSeeds.has(wild.seedKey) };
  // ⑨ 플레이어 마을(마을 3 — 세운 사람 chiefC) — 촌장 · 구성원(접속한 사람)에게 한 줄 · 남에게 0(앞 사람들은 나간다)
  for (const [k, p] of [...H.players]) if (!p.isNpc) H.players.delete(k);
  const chief = mkP('chiefC', 1000, 1300, { vid: 3, zone: 'hanbando' }), mem = mkP('memK', 1001, 1300, { vid: 3, zone: 'hanbando' }), other = mkP('othO', 1002, 1300, { vid: 1, zone: 'hanbando' });
  for (const p of [chief, mem, other]) H.players.set(p.pid, p);
  const n0 = notes.length;
  const Ev = require(EFILE);
  const ev3 = { day: world.day, vid: 3, type: 'TRACE', item: Ev.traceItem({ kind: 'tree', nm: '', dirs: ['북쪽'] }), mag: 1, meta: null };
  S.day([ev3, { day: world.day, vid: 1, type: 'TRACE', item: Ev.traceItem({ kind: 'tree', nm: '', dirs: ['북쪽'] }), mag: 1, meta: null }]);
  const got = notes.slice(n0).filter((n) => n.type === 'notice').map((n) => [n._to, n.text]);
  out.i = { got, want: '시험3 사람들 — ' + Ev.newsLine(ev3) };   // 알림 경계(`Notice.normalize`)가 머리 이모지를 걷어 종류로 옮긴다
  process.stdout.write('@@' + JSON.stringify(out) + '\n'); process.exit(0);
}

// ── ㉯ 마을 · 장부 아이 ──────────────────────────────────────────────────────────
function vilChild(bait) {
  process.env.T1447_PERSON_GRUDGE = '1'; process.env.T1520_PUNISH_FLOW = '0';
  Object.assign(process.env, { ENABLE_VILLAGES: '0' });
  baitHook(bait);
  const un = quiet();
  process.on('uncaughtException', fail);
  const SV = require(VFILE), Ev = require(EFILE);
  un();
  const out = {};
  const mkVil = (dbId, ccx, ccy) => ({ dbId, name: '시험' + dbId, ccx, ccy, _terrSet: new Set([ccx + ',' + ccy]), econ: { name: '시험' + dbId, npcs: [{ id: 0 }], storage: {} } });
  const V1 = mkVil(1, 500, 500), V2 = mkVil(2, 520, 500);
  const world = { day: 40, villages: [] };
  SV.__t1447.setup({ villages: [V1, V2], byDbId: new Map([[1, V1], [2, V2]]), byEcon: new Map(), world, zoneId: 'test' });
  const BS = 32, P = (dx, dy) => ({ x: (500 + dx) * BS + BS / 2, y: (500 + dy) * BS + BS / 2 });
  // ⑩ 나무 셋(해 뜨는 쪽 둘 · 북쪽 하나) + 바위 하나(해 뜨는 쪽) — 같은 날
  //   ★[T2175] 방위말 = 화면에서 보는 쪽(세계 차를 화면으로 돌림) — 화면 오른쪽 = 세계 북동(+x −y) · 화면 위 = 세계 북서(−x −y)
  for (const [k, dx, dy] of [['tree', 9, -9], ['tree', 11, -10], ['tree', -10, -10], ['rock', 7, -7]]) SV.t1535Saw(V1, Object.assign({ kind: k, nm: '' }, P(dx, dy)));
  const tr = SV.__t1535.traces();
  out.j = { rows: tr, again: SV.__t1535.traces().length };
  // ⑪ 장부 — 그날 사건 · 제 마을은 그날 · 이웃은 소문 도달 날 뒤(T7 그대로) · 줄 꼴
  const L = Ev.createLedger({ econV2: fakeE2, geo: { vids: () => [1, 2], dist: (a, b) => (a === b ? 0 : 6000) } });
  const evs = L.scanDay(world, world.day, { traces: tr });
  const T = evs.filter((e) => e.type === 'TRACE');
  const dly = L.delayTo ? L.delayTo(1, 2) : null;
  const vis = (vid, today) => L.visibleEvents(vid, { n: 20, today }).rows.filter((r) => r.ev.type === 'TRACE').length;
  out.k = { n: T.length, items: T.map((e) => e.item), mags: T.map((e) => e.mag), brief: T.map((e) => Ev.briefLine(e)), news: T.map((e) => Ev.newsLine(e)),
    own: vis(1, world.day), dly, nbBefore: dly != null && isFinite(dly) ? vis(2, world.day + dly - 1) : null, nbAt: dly != null && isFinite(dly) ? vis(2, world.day + dly) : null,
    types: Ev.TYPES.includes('TRACE'), deed: (Ev.DEED_TYPES || []).includes('TRACE'), foreign: (Ev.DEED_FOREIGN || []).includes('TRACE'), extraKeys: Object.keys(SV.__t1535.extra()),
    //   연표(일 유형) — 다섯 필드로 같은 줄(㉝ 계약 · 연표 표는 meta 를 안 담는다)
    chron: L.chronOf(1).filter((e) => e.type === 'TRACE').map((e) => [Ev.briefLine(e), Ev.briefLine({ vid: e.vid, day: e.day, type: e.type, item: e.item, mag: e.mag })]) };
  // ⑬ 종류마다 제 줄 — 자연물 정본 표 둘(`chunk.js RESOURCE_HP_TABLE` · `GROVE_KINDS`)에서 읽는다(목록을 여기 안 적는다 — 새 종류가 생기면 이 검사가 먼저 안다)
  const CH = require(path.join(ROOT, 'server', 'chunk'));
  const ks = [...new Set(Object.keys(CH.RESOURCE_HP_TABLE).filter((k) => k !== 'water_pool').map((k) => (k === 'sapling' ? 'tree' : k)).concat(Object.keys(CH.GROVE_KINDS || {}), ['crop', 'bld']))];
  const ln = (k, mag) => Ev.briefLine({ vid: 1, day: world.day, type: 'TRACE', item: Ev.traceItem({ kind: k, nm: '', dirs: ['북쪽'] }), mag });
  out.m = ks.map((k) => [k, ln(k, 1), ln(k, 3)]);
  // ⑭ 붐비는 날 — 이웃 마을(2)의 집 아홉 채가 소문으로 오늘 들어오고(이웃이 장부에 먼저 선다 — 들어온 차례로는 이웃이 앞) · 제 마을(1)은 오늘 흔적 하나
  const L2 = Ev.createLedger({ econV2: fakeE2, geo: { vids: () => [1, 2], dist: (a, b) => (a === b ? 0 : 6000) } });
  const d2 = L2.delayTo ? L2.delayTo(2, 1) : null;
  if (d2 != null && isFinite(d2) && d2 > 0) {
    const W2 = { day: world.day - d2, villages: [] };
    L2.scanDay(W2, W2.day, { builds: Array.from({ length: 9 }, () => ({ vid: 2, kind: 'house' })) });
    L2.scanDay(world, world.day, { traces: [{ vid: 1, kind: 'berry_bush', nm: '', n: 1, dirs: ['북쪽'] }] });
    const r8 = L2.visibleEvents(1, { n: 8, today: world.day }).rows, all = L2.visibleEvents(1, { n: 40, today: world.day }).rows;
    out.n = { d2, n: r8.length, trace: r8.filter((r) => r.ev.type === 'TRACE').length, first: r8.length ? r8[0].ev.type : null, built8: r8.filter((r) => r.ev.type === 'BUILT').length,
      builtAll: all.filter((r) => r.ev.type === 'BUILT' && r.heard === world.day).length, heard: [...new Set(r8.map((r) => r.heard))] };
  } else out.n = { d2 };
  process.stdout.write('@@' + JSON.stringify(out) + '\n'); process.exit(0);
}

function run(kind, bait, mode) {
  const r = spawnSync(process.execPath, [__filename, '--' + kind, bait || '-', mode || '-'], { encoding: 'utf8', timeout: 240000, maxBuffer: 64 * 1024 * 1024, env: Object.assign({}, process.env) });
  const line = String(r.stdout || '').split('\n').find((l) => l.startsWith('@@'));
  if (!line) return { err: `아이 출력 없음(rc ${r.status}) ${String(r.stderr || '').slice(-600)}` };
  return JSON.parse(line.slice(2));
}
//   판정 줄(본 판 · 미끼 판이 같은 술어를 부른다)
const kinds = (a) => a.marks.map((m) => m.kind).sort().join(',');
const J = {
  zA: (z) => z.a.harm === 0 && !z.a.note && z.a.seenNote === 0 && kinds(z.a) === 'berry_bush,bld,crop,rock,tree' && z.a.marks.every((m) => !m.keys.some((k) => /pid|player|name|who/i.test(k))) && z.a.ledger === z.a.marks.find((m) => m.kind === 'berry_bush').g,
  zB: (z) => z.b.marks === 5 && z.b.q === 0,
  zC: (z) => z.c.marks === 0 && z.c.t1.length === 5 && z.c.t1.every((q) => q.vid === 1 && q.n === 1 && q.dirs.length === 1) && z.c.t2.length === 0 && z.c.harm === 0 && z.c.t1.some((q) => q.kind === 'bld' && q.nm === '벽'),
  zD: (z) => z.d.harm === 0 && z.d.mark && z.d.asleep === 0 && z.d.awake.join() === 'berry_bush',
  zE: (z) => !z.e.m1 && !z.e.m3 && z.e.harm === 0,
  zF: (z) => z.f.mkBefore && z.f.hBefore === 0 && !z.f.mkAfter && z.f.hAfter > 0,
  zG: (z) => z.g.before7.every(Boolean) && z.g.stage === 'mature' && z.g.gone7[0] === false && z.g.gone7[1] === false && z.g.gone7[2] === true && z.g.t7.join() === 'rock:1',
  zH: (z) => !z.h.planted && z.h.none === 1 && !z.h.wild && z.h.wildLedger,
  zI: (z) => z.i.got.length === 2 && z.i.got.every(([to, t]) => (to === 'chiefC' || to === 'memK') && t === z.i.want) && /니다\.$/.test(z.i.want),
  vJ: (v) => { const r = v.j.rows; const t = r.find((q) => q.kind === 'tree'), k = r.find((q) => q.kind === 'rock'); return r.length === 2 && t && t.n === 3 && t.dirs.join() === '해 뜨는 쪽,북쪽' && k && k.n === 1 && k.dirs.join() === '해 뜨는 쪽' && v.j.again === 0; },
  vK: (v) => { const k = v.k; return k.n === 2 && k.types && k.deed && !k.foreign && k.chron.length === 2 && k.chron.every(([a, b]) => a && a === b) && k.own === 2 && k.dly > 0 && k.nbBefore === 0 && k.nbAt === 2 &&
    k.brief.every((l) => /^누군가 /.test(l) && /네\.$/.test(l) && !/[0-9]/.test(l)) && k.news.every((l) => /^누군가 /.test(l) && /니다\.$/.test(l) && !/[0-9]/.test(l)) &&
    k.brief.some((l) => l === '누군가 해 뜨는 쪽과 북쪽에서 우리 나무를 몇 그루 베어 갔네.') && k.brief.some((l) => l === '누군가 해 뜨는 쪽에서 우리 바위를 깨 갔네.') && k.extraKeys.includes('traces'); },
  vM: (v) => v.m.length >= 12 && v.m.every(([k, a, b]) => /^누군가 북쪽에서 우리 /.test(a) && /네\.$/.test(a) && !/우리 마을 것/.test(a) && !/우리 마을 것/.test(b) && a !== b),
  vN: (v) => v.n.n === 8 && v.n.trace === 1 && v.n.first === 'TRACE' && v.n.built8 === 7 && v.n.builtAll === 9 && v.n.heard.length === 1,
  off: (o) => o.off.marks === 0 && o.off.Z.made === 0 && o.off.Z.checks === 0 && o.off.saw === false && o.off.q === 0 && o.off.keys.join() === 'caravanDelays,builds,rescues,starved,slain' && o.off.tell === 0 && o.off.notes === 0 && o.off.harm === 0,
};
function main() {
  let pass = 0, fail = 0;
  const ok = (c, name, detail) => { if (c) { pass++; console.log(`  ✓ ${name}${detail ? ' — ' + detail : ''}`); } else { fail++; console.log(`  ✗ ${name}${detail ? ' — ' + detail : ''}`); } };
  const safe = (f, x) => { try { return !!f(x); } catch (e) { return false; } };
  console.log('[㉮ 존 — 표지 · 봄 · 자는 몸 · 제 마을 · 본 해코지 · 사라진 자국 · 자국 없음 · 플레이어 마을]');
  const z = run('zone');
  if (z.err || !z.on || !z.a) { for (const n of ['①', '②', '③', '④', '⑤', '⑥', '⑦', '⑧', '⑨']) ok(false, `${n} 존 아이`, z.err || '흔적 문이 안 선다(옛 코드)'); }
  else {
    ok(safe(J.zA, z), '① 못 본 해코지 — 원한 0 · 이름 0 · 다섯 자국에 표지(덤불 · 나무 = 벤 장부의 그 날 · 깎인 바위 · 친 벽 · 거둔 밭 칸) · 표지에 사람 칸 없음', JSON.stringify(z.a));
    ok(safe(J.zB, z), '② 아무 몸도 안 보면 — 훑어도 표지 다섯 그대로 · 마을 쪽 줄 0', JSON.stringify(z.b));
    ok(safe(J.zC, z), '③ 깬 몸이 볼 수 있는 거리 안에 들면 마을이 안다 — 다섯 자국 한 번씩(다시 훑어도 0) · 종류 · 이름(벽) · 쪽 · 원한은 여전히 0', JSON.stringify({ t1: z.c.t1, t2: z.c.t2, marks: z.c.marks, harm: z.c.harm }));
    ok(safe(J.zD, z), '④ 침상에 누운 몸(취침)은 못 본다 — 같은 칸 곁의 해코지도 원한 0 · 표지 · 훑어도 0 · 깨어 나오면 그때 본다', JSON.stringify(z.d));
    ok(safe(J.zE, z), '⑤ 제 마을 사람이 한 것 — 표지 0(NPC 마을 소속 · 사람이 세운 마을 구성원)', JSON.stringify(z.e));
    ok(safe(J.zF, z), '⑥ 본 사람이 있는 해코지 — 원한 > 0 · 앞서 몰래 깎은 같은 바위의 표지는 지운다(소식 두 번 0 · 소급 0)', JSON.stringify(z.f));
    ok(safe(J.zG, z), '⑦ 자국이 사라지면 아무도 모른다 — 덤불 다시 열림(한 해 뒤) · 벽 고침 → 표지 지움 · 깎인 바위는 그대로라 몸이 오면 안다', JSON.stringify(z.g));
    ok(safe(J.zH, z), '⑧ 자국이 안 남는 것(심은 나무 — 행째 지워진다) · 영토 밖 — 표지 0(영토 밖 덤불은 벤 장부에만)', JSON.stringify(z.h));
    ok(safe(J.zI, z), '⑨ 플레이어 마을 — 그 줄이 선 날 촌장 · 구성원(접속한 사람)에게 하십시오체 한 줄 · 다른 마을 사람 · NPC 마을 줄은 0', JSON.stringify(z.i));
  }
  console.log('\n[㉯ 마을 · 장부 — 한 줄로 묶기 · 사건 · 소문 · 줄 꼴]');
  const v = run('vil');
  if (v.err || !v.j) ok(false, '⑩ ⑪ ⑬ ⑭ 마을 · 장부 아이', v.err || '흔적 문이 안 선다(옛 코드)');
  else {
    ok(safe(J.vJ, v), '⑩ 같은 날 같은 것은 한 줄 — 나무 셋(두 쪽) + 바위 하나 → 줄 둘 · 쪽은 많이 본 쪽부터(방위말 정본) · 가져가면 비운다', JSON.stringify(v.j));
    ok(safe(J.vK, v), '⑪ 장부 사건 TRACE(일 유형 — 같은 날 값보다 먼저 · 제 연표에 다섯 필드 줄 · 이웃 연표 밖) — 제 마을은 그날 · 이웃은 소문 도달 날에(하루 전 0) · 촌장 하게체 · 화면 하십시오체 · 숫자 0 · "누군가"(이름 0)', JSON.stringify(v.k));
    ok(safe(J.vM, v), '⑬ 종류마다 제 줄 — 영토 안에서 거둘 수 있는 자연물(정본 표 둘에서 읽음) · 밭 · 건물이 다 제 문장 · 뭉뚱그린 "우리 마을 것" 0 · 하나 ≠ 여럿', JSON.stringify(v.m));
    ok(safe(J.vN, v), '⑭ 붐비는 날 — 이웃 마을 집 아홉 채 소문이 같은 날 들어와도 제 흔적 줄이 소식 여덟 줄 안(맨 앞) · 이웃 일 일곱 줄은 그대로', JSON.stringify(v.n));
  }
  console.log('\n[㉰ 끔]');
  const zo = run('zone', '-', 'zoff');
  ok(!zo.err && zo.off && safe(J.off, zo), '⑫ 손잡이 끔 — 표지 0 · 훑기 0 · 마을 쪽 줄 0 · 그날 일 = 종전 다섯 칸 · 촌장 알림 0 · 원한 0', zo.err || JSON.stringify(zo.off));

  console.log('\n[미끼 열 — 사본마다 자리 꼭 한 번 · 빨강 줄]');
  const B = (name, kind, mode, red) => {
    const r = run(kind, name, mode);
    const n = (() => { const b = BAITS[name]; let src = ''; try { src = require('fs').readFileSync(b.file, 'utf8'); } catch (e) { return 0; } return LB.count(src, b.at[0]); })();
    let isRed = false, why = '';
    try { isRed = !r.err && !r.baitErr && red(r); why = r.err || r.baitErr || ''; } catch (e) { why = e.message; }
    return { n, red: n === 1 && isRed, why: why ? ' · ' + String(why).slice(0, 200) : '' };
  };
  let b;
  b = B('grudge', 'zone', '-', (r) => !J.zA(r)); ok(b.red, '미끼 흔적(못 본 해코지)으로 원한이 쌓이는 사본 → ① 빨강', `바꾼 자리 ${b.n}${b.why}`);
  b = B('nobody', 'zone', '-', (r) => !J.zB(r)); ok(b.red, '미끼 아무 몸도 안 봤는데 소식이 뜨는 사본 → ② 빨강', `바꾼 자리 ${b.n}${b.why}`);
  b = B('own', 'zone', '-', (r) => !J.zE(r)); ok(b.red, '미끼 제 마을 사람이 거둔 것에 소식(표지)이 서는 사본 → ⑤ 빨강', `바꾼 자리 ${b.n}${b.why}`);
  b = B('daily', 'zone', '-', (r) => !J.zC(r)); ok(b.red, '미끼 같은 흔적에 날마다 소식이 뜨는 사본 → ③ 빨강', `바꾼 자리 ${b.n}${b.why}`);
  b = B('offdiff', 'zone', 'zoff', (r) => !J.off(r)); ok(b.red, '미끼 끔에서 한 칸이라도 다른 사본(장부에 넘기는 그날 일에 흔적 칸) → ⑫ 빨강', `바꾼 자리 ${b.n}${b.why}`);
  b = B('abed', 'zone', '-', (r) => !J.zD(r)); ok(b.red, '미끼 자는 몸도 보는 사본 → ④ 빨강', `바꾼 자리 ${b.n}${b.why}`);
  b = B('alive', 'zone', '-', (r) => !J.zG(r)); ok(b.red, '미끼 자국이 사라져도(다시 열린 덤불 · 고친 벽) 소식이 뜨는 사본 → ⑦ 빨강', `바꾼 자리 ${b.n}${b.why}`);
  b = B('planted', 'zone', '-', (r) => !J.zH(r)); ok(b.red, '미끼 자국이 안 남는 것(행째 지워진 심은 나무)에도 표지가 서는 사본 → ⑧ 빨강', `바꾼 자리 ${b.n}${b.why}`);
  b = B('split', 'vil', '-', (r) => !J.vJ(r)); ok(b.red, '미끼 같은 날 같은 것을 쪽마다 따로 줄 세우는 사본 → ⑩ 빨강', `바꾼 자리 ${b.n}${b.why}`);
  b = B('crowd', 'vil', '-', (r) => !J.vN(r)); ok(b.red, '미끼 같은 날 같은 무게면 들어온 차례인 사본(이웃 소문에 밀림) → ⑭ 빨강', `바꾼 자리 ${b.n}${b.why}`);
  console.log(`\n결과: ${pass} 통과 · ${fail} 실패`);
  process.exit(fail ? 1 : 0);
}

if (process.argv[2] === '--zone') zoneChild(process.argv[3], process.argv[4]);
else if (process.argv[2] === '--vil') vilChild(process.argv[3]);
else main();

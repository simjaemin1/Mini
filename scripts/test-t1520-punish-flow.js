// @regress
// @bait 20
// === scripts/test-t1520-punish-flow.js — T1520 원한과 토벌: "적으로 본다"는 선 하나 · 넘은 뒤는 연속(★재민 판정 89 · 90 · 98 · 99 · 손잡이 `T1520_PUNISH_FLOW`) ==================
// 정본 `설계/설계_T1520_토벌흐름.md` · 운영 함수 그대로(사본 0). 날짜 · 벽시계 0(날 = 꾸민 세계 날).
//   ㉮ 셈(`server/grudge.js` 순수 · 켬):
//      ①a 부호 — 막힌 값 ↑ → x ↑ · 거리 ↑ → x ↓ · 상대의 힘(곁에 있음) ↑ → x ↓ · 벽(할 일) ↑ → x ↓ · 남는 일손 ↑ → x ↑ · 풀 것 ↓ → x ↓
//      ①b 튀는 자리 0 — 입력마다 가장 큰 걸음의 칸을 네 번 확대해 걸음이 1/10 밑으로 준다(계단이면 안 준다)
//      ①c 선 앞뒤 — 선 바로 아래 x = 0 · 선 = 0 · 바로 위 x ≈ 0(0 에서 조금씩 자란다)
//      ①d 덧붙임 둘 — 거둔 것 하나의 값: 거리 ↑ → ↓ · 물건 값 ↑ → ↑ · 일손 값 ↑ → ↓ · 0 이 되는 거리 = 식 · 그 둘레 이어짐
//      ①e 땅 원한 장부 — 하루 = 어제 × 0.995 + 그날 몫 · 0 ~ 1 · 0.01 밑 0 · 명분 = 값 ≥ 0.45(칸 수 아님)
//      ①f 친 건물 = (재료 + 다시 짓는 품 × 사람-날 값) × 깎은 몫
//   ㉯ 마을 아이(villages.js 그대로 · 꾸민 땅 · 꾸민 마을 · 켬):
//      ②a 땅 원한이 날마다 쌓인다 — 그날 막힌 칸의 값 ÷ 300 · 어제 × 0.995 · 넓힐 힘(want) 안의 칸만
//      ②b 토벌 = 쌓기 — 날마다 먹을 것이 곳간에서 더미로 · 한 번 치가 차면 떠난다 · 몸이 걸어간다 · 한 일만큼(다 하면 다) 푼다 · 땅 원한 −= 푼 칸 값 · 남은 먹을 것 곳간으로 · 쉬는 날 0
//      ②c 촌장 — 같은 셈의 비용 줄 · 먹을 것은 그날 곳간에서
//      ②d 값 단위 — 시세를 다섯 배로 해도 같은 x · 몸 수 · 한 번 치
//      ②e 거둔 자리까지 걸어서 가는 길(몸 길 — 막힌 띠를 돌아간다 · 곧은 줄 아님)
//      ②f 처음 막힌 날 가입을 권한다(한 번 · 켬이면 그날 몫이 장부를 먼저 세워도 — 덧붙임 넷 3 "마을이 먼저 가입을 권한다")
//      ②g 원정 중 땅 원한이 선 아래로(코너 케이스) — 치지 않고 그 자리에서 걸어서 돌아온다 · 먹은 몫은 간 만큼 · 남은 먹을 것은 곳간으로
//   ㉰ 존 아이(zone.js 그대로 · 꾸민 마을 셋 · 켬):
//      ③a 거둔 것 — 멀수록 조금 작다(걸어서 가는 길로 잰다) · 영토 밖 0 · 시세 다섯 배여도 같은 원한
//      ③b 길 막기 — 치운 품 ÷ 300(주인 없는 땅 ½ · 0.072 아님) · 돌아간 걸음 = 지나는 몸 × 더 걸은 품 · 치우면 멎는다
//      ③c 마을 벽 — 깎은 몫 × 재료 값 ÷ 원한 1 의 값(300날) · 땅 원한은 거래를 안 막고 · 들면 지운다
//   ㉱ 낡음 켬 존 아이 — 움집 벽 = 그 집(재료 + 다시 짓는 품 넷) × 깎은 몫 · 다 낡은 벽은 남은 체력까지만
//   ㉲ 끔 — 원한 1 = 100날 · 길 막기 0.072 · 칸 수 명분 · T1520 셈 0
//   미끼 스물(파일 안 · 자리 꼭 한 번 · 빨강 줄 단언) — 카드 할 일 6 · 덧붙임 둘 · 셋 · 넷 · 다섯의 미끼 줄 그대로 + 거리 무시.
// 실행: node scripts/test-t1520-punish-flow.js
'use strict';
if (require.main === module) require('./lib-port').noCentral();
const path = require('path');
const { spawnSync } = require('child_process');
const LB = require('./lib-bait');
const ROOT = path.join(__dirname, '..');
const ZFILE = path.join(ROOT, 'server', 'zone.js'), VFILE = path.join(ROOT, 'server', 'villages.js'), GFILE = path.join(ROOT, 'server', 'grudge.js');
const W = require(path.join(ROOT, 'sim', 'war-core'));
const BAITS = {
  jump: { file: GFILE, at: ['function excessOf(gL) { return gL > TH ? (gL - TH) / gL : 0; }', 'function excessOf(gL) { return gL >= TH ? 1 : 0; }   // 미끼 — 선을 넘는 순간 다 되찾으려 한다(한꺼번에)'] },
  nodist: { file: GFILE, at: ['  const T = 2 * n * w + Wk;', '  const T = Wk;   // 미끼 — 걸음을 안 센다'] },
  nolabor: { file: GFILE, at: ['function bldValue(M, B, pf, cut) { return ((M > 0 ? M : 0) + (B > 0 ? B : 0) * (pf > 0 ? pf : 0)) * (cut > 0 ? cut : 0); }', 'function bldValue(M, B, pf, cut) { return (M > 0 ? M : 0) * (cut > 0 ? cut : 0); }   // 미끼 — 다시 짓는 품을 뺀다'] },
  cells: { file: GFILE, at: ['  return { ok: v >= TH, n: blk.length, v, size, need: Infinity, line: TH, rim: 0, cells };', '  return { ok: blk.length >= 5, n: blk.length, v, size, need: Infinity, line: TH, rim: 0, cells };   // 미끼 — 칸 수로 명분'] },
  offdiff: { file: GFILE, at: ['const VALUE_DAYS = FLOW ? 300 : 100;', 'const VALUE_DAYS = FLOW ? 300 : 101;   // 미끼 — 끔에서 한 칸 다르다'] },
  frac30: { file: VFILE, at: ['  for (const k of order) { const m = R.per[k] != null ? R.per[k] : 0; if (used + m > budget + 1e-9) break; used += m; take.push(k); }', '  for (const k of order) { const m = R.per[k] != null ? R.per[k] : 0; if (take.length >= Math.ceil(order.length * 0.3)) break; used += m; take.push(k); }   // 미끼 — 박은 몫 30 %'] },
  rest: { file: VFILE, at: ["      if (_t1447Jobs.some((j) => j.st !== 'done' && j.vid === vil.dbId && j.pid === pid)) continue;   // 나가 있다 — 더미는 그대로", "      if (_t1447Jobs.some((j) => j.st !== 'done' && j.vid === vil.dbId && j.pid === pid)) continue; { const _g = Grudge.landOf(e, pid); if (_g && _g.raid != null && d < _g.raid + 40) continue; }   // 미끼 — 쉬는 날 40"] },
  teleport: { file: VFILE, at: ['      if (!alive.every((pid) => _t1423Arrived(state.bodyExits && state.bodyExits.get(pid)))) continue;\n      job.arriveDay = d; S.arrive++;\n      for (const pid of alive) {', '      // 미끼 — 그날 닿는다(순간 이동)\n      job.arriveDay = d; S.arrive++;\n      for (const pid of alive) {'] },
  flat: { file: VFILE, at: ['tau = _t1520Tau(L);', 'tau = 0 * _t1520Tau(L);   // 미끼 — 영토 안이면 어디든 같은 값'] },
  straight: { file: VFILE, at: ['L = _t1520Walk(vil.dbId, from.x, from.y, px, py)', 'L = Math.hypot(px - from.x, py - from.y)   /* 미끼 — 곧은 줄로 잰다 */'] },
  nodetour: { file: VFILE, at: ['if (!(dl > 0.5)) return 0;', 'return 0;   // 미끼 — 돌아간 걸음을 안 센다'] },
  stillblock: { file: VFILE, at: ['if (!dp.t1520PieceAlive(o.owner, o.cells, o.claim)) { _t1520Det.delete(sig);', 'if (false) { _t1520Det.delete(sig);   /* 미끼 — 치운 뒤에도 쌓인다 */'] },
  nocalm: { file: VFILE, at: ["      if (T1520_FLOW && job.t1520 && job.t1520.by === 'npc' && vil && vil.econ && Grudge.landV(vil.econ, job.pid) < Grudge.TH) { _t1520Calm(job, vil, alive, d); continue; }", '      // 미끼 — 원정 중 선 아래로 내려가도 그대로 간다'] },
  nooffer: { file: VFILE, at: ['first = T1520_FLOW ? !(_g0 && _g0.c && _g0.c.length) : !_g0;', 'first = !_g0;   // 미끼 — 켬이면 그날 몫이 장부를 먼저 세워 처음 막힌 날을 못 알아본다(권함 0)'] },
  wantall: { file: VFILE, at: ['  const B = Grudge.pickBlocked(all, want); if (!B.length) return 0;', '  const B = Grudge.pickBlocked(all, all.length); if (!B.length) return 0;   // 미끼 — 넓힐 힘 밖의 칸까지 쌓는다'] },
  outside: { file: ZFILE, at: ['  const vil = SimVillages.villageOfCell ? SimVillages.villageOfCell(cx, cy) : null;\n  if (!vil || !vil.econ) return 0;', '  const vil = (SimVillages.villageOfCell && SimVillages.villageOfCell(cx, cy)) || (SimVillages.villageByDbId && SimVillages.villageByDbId(1));   // 미끼 — 영토 밖도 가까운 마을에\n  if (!vil || !vil.econ) return 0;'] },
  count: { file: ZFILE, at: ['  const g = ell / Grudge.VALUE_DAYS * (onClaim ? 1 : Grudge.FREE_MUL);', '  const g = Grudge.BLOCK_G * (onClaim ? 1 : Grudge.FREE_MUL);   // 미끼 — 횟수로 쌓는다'] },
  joinkeep: { file: ZFILE, at: ['  if (vil && vil.econ && Grudge.landClear(vil.econ, player.playerId)) _t1447Z.clear++;', '  // 미끼 — 들어도 땅 원한이 남는다'] },
  landtrade: { file: ZFILE, at: ['  if (!vil || !vil.econ || !Grudge.harmShut(vil.econ, player.playerId)) return null;\n  _t1447Z.trade++;', '  if (!vil || !vil.econ || !(Grudge.harmShut(vil.econ, player.playerId) || Grudge.landV(vil.econ, player.playerId) >= Grudge.TH)) return null;   // 미끼 — 땅 원한이 거래를 막는다\n  _t1447Z.trade++;'] },
  nodecay: { file: ZFILE, at: ['    const Hh = T1438_DECAY ? _t1438Hp(b) : null;   // 한 값(낡는 종류) — 지금 낡은 체력', '    const Hh = null;   // 미끼 — 낡음을 안 읽는다'] },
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
//   꾸민 값표(그림자 값 자리 — 시세 축은 곳간 형편이 드는 econ 이 필요하다) · `PS` = 값 단위 배수(②d · ③a 값 단위 검사)
const FAKE_PRICE = { food: 2, wood: 1, stone: 0.5, wheat: 1.5, fruit: 1, weapon: 6, meat: 3, hide: 0.5 };   // ★[T1520 덧붙임 여섯] 무기 · 고기 · 가죽 — 나설 몸(전사 · 사냥꾼)의 하루 버는 값(econ 가치표 × 값)이 0 이 아니게(몸값 = 버는 값 — PM 결정)
let PS = 1;
const fakeE2 = { shadowPricesOf: (e, keys) => { const o = {}; for (const k of keys) o[k] = (FAKE_PRICE[k] || 0) * PS; return o; }, computeShadowPrices: () => { const o = {}; for (const k in FAKE_PRICE) o[k] = FAKE_PRICE[k] * PS; return o; } };
const quiet = () => { const _log = console.log; console.log = () => {}; console.warn = () => {}; console.error = () => {}; return () => { console.log = _log; }; };
const fail = (e) => { process.stdout.write('@@' + JSON.stringify({ err: String(e && e.stack).slice(0, 900) }) + '\n'); process.exit(4); };

// ── ㉮ 셈 아이 ─────────────────────────────────────────────────────────────
function calcChild(bait) {
  process.env.T1447_PERSON_GRUDGE = '1'; process.env.T1520_PUNISH_FLOW = '1';
  baitHook(bait);
  process.on('uncaughtException', fail);
  const G = require(GFILE), out = { flow: G.FLOW, vd: G.VALUE_DAYS };
  const pRel = (dq) => 1 + dq / 40;   // 곳간 40 의 식량 값이 덜수록 곧게 오르는 꼴(꾸민 곡선)
  const base = { gL: 0.6, gH: 0.05, vd: G.VALUE_DAYS, dk: G.DK, H: 365, W: 0.3, w: 0.02, r: G.RATION, pi: 0, nMax: 6, N: 12, pRel, fund: 0 };
  const X = (o) => G.t1520X(Object.assign({}, base, o || {}));
  //   바탕 — x 가 한 번 치의 가운데(속)인 g_L(부호가 보이게) · 이분 찾기
  let a = G.TH, b = 1;
  for (let i = 0; i < 200; i++) { const m = (a + b) / 2, q = X({ gL: m }); if (q.x < q.T / 2) a = m; else b = m; }
  base.gL = (a + b) / 2;
  const x0 = X();
  out.base = { gL: base.gL, x: x0.x, T: x0.T, n: x0.n, MB: x0.MB, F: x0.F };
  const dx = (o) => X(o).x - x0.x;
  out.sign = { gLup: dx({ gL: base.gL + 0.01 * (base.gL - G.TH) }), wUp: dx({ w: base.w * 1.5 }), piUp: dx({ pi: 0.001 }), wallUp: dx({ W: base.W * 1.2 }), Nup: dx({ N: base.N * 1.5 }),
    freeDown: dx({ gL: G.TH + 0.98 * (base.gL - G.TH), gH: base.gH * 0.98, W: base.W * 0.98 }) };
  //   튀는 자리 — 입력마다 [lo, hi] 를 400 칸으로 훑어 가장 큰 걸음의 칸을 찾고, 그 칸을 다시 400 칸으로(네 번 확대) — 이어지면 걸음이 줄고 계단이면 그대로다
  const sweep = (key, lo, hi, n) => { let mx = -1, at = lo, prev = null; for (let i = 0; i <= n; i++) { const v = lo + (hi - lo) * i / n, x = X({ [key]: v }).x; if (prev != null && Math.abs(x - prev) > mx) { mx = Math.abs(x - prev); at = v - (hi - lo) / n; } prev = x; } return { mx, a: at, b: at + (hi - lo) / n }; };
  const zoom = (key, lo, hi) => { let r = sweep(key, lo, hi, 400); const j0 = r.mx; for (let z = 0; z < 4; z++) r = sweep(key, r.a, r.b, 400); return [j0, r.mx]; };
  out.cont = {};
  for (const [k, lo, hi] of [['gL', G.TH - 0.02, base.gL + 0.02], ['gH', 0, 0.5], ['w', 0, 0.1], ['pi', 0, 0.01], ['N', 4, 40], ['W', 0.05, 1]]) out.cont[k] = zoom(k, lo, hi);
  //   선 앞뒤 — 바로 아래 · 선 · 바로 위 · 위로 조금씩
  const ramp = []; for (let i = 0; i <= 40; i++) { const g = G.TH + (base.gL - G.TH) * 1.2 * i / 40; ramp.push([+g.toFixed(6), +X({ gL: g }).x.toFixed(6)]); }
  out.line = { below: X({ gL: G.TH - 1e-9 }).x, at: X({ gL: G.TH }).x, above: X({ gL: G.TH + 1e-7 }).x, T: x0.T, ramp };
  //   덧붙임 둘 — 거둔 것 하나의 값(값 5 · 사람-날 1 · 한 번에 여덟 · 한쪽 걸음 0.01 사람-날)
  const gu = (o) => G.gatherUnit(o.p != null ? o.p : 5, o.pf != null ? o.pf : 1, o.k != null ? o.k : 8, o.tau != null ? o.tau : 0.01);
  const z = G.gatherZeroTau(5, 1, 8);
  let gj1 = 0, gj2 = 0; { let p = null; for (let i = 0; i <= 200; i++) { const v = gu({ tau: 2 * z * i / 200 }); if (p != null) gj1 = Math.max(gj1, Math.abs(v - p)); p = v; } p = null; for (let i = 0; i <= 2000; i++) { const v = gu({ tau: 2 * z * i / 2000 }); if (p != null) gj2 = Math.max(gj2, Math.abs(v - p)); p = v; } }
  out.g2 = { dist: gu({ tau: 0.02 }) - gu({}), price: gu({ p: 6 }) - gu({}), labor: gu({ pf: 1.5 }) - gu({}), z, atZ: gu({ tau: z }), nearZ: gu({ tau: z * 0.999 }), far: gu({ tau: z * 1.5 }), jump: [gj1, gj2] };
  //   땅 원한 장부
  { const e = {}; G.landIn(e, 'p', 0.1, 1); G.landDayV(e, G.DK); const v1 = G.landV(e, 'p'); G.landDayV(e, G.DK); const v2 = G.landV(e, 'p'); G.landIn(e, 'p', 3, 2); G.landDayV(e, G.DK); const v3 = G.landV(e, 'p');
    const f = {}; G.landIn(f, 'q', 0.0101, 1); G.landDayV(f, G.DK); const f1 = G.landV(f, 'q'); G.landDayV(f, G.DK); const f2 = G.landV(f, 'q'); G.landDayV(f, G.DK); const f3 = G.landV(f, 'q');
    const s5 = {}; for (let i = 0; i < 5; i++) { G.landIn(s5, 'w', 0.001, i); G.landDayV(s5, G.DK); } const small = G.landV(s5, 'w');
    const sq = []; for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) sq.push([x, y]);
    G.ciBuild([{ cid: 1, pid: 's', kind: 'personal', state: 'active', cells: sq }], 'calc1');
    const c = { _grudgeLand: { s: { c: ['0,0', '1,0', '2,0', '0,1', '1,1', '2,1'], d0: 1, v: 0.3 } } };
    const cA = G.casusV(c, 's'); c._grudgeLand.s.v = 0.46; c._grudgeLand.s.c = ['0,0']; const cB = G.casusV(c, 's');
    out.land = { v1, v2, v3, f1, f2, f3, small, low: [cA.ok, cA.n, cA.v], high: [cB.ok, cB.n, cB.v, cB.cells.length] }; }
  out.bld = [G.bldValue(10, 4, 2, 0.5), G.bldValue(10, 0, 2, 0.5), G.bldValue(10, 4, 2, 0)];
  process.stdout.write('@@' + JSON.stringify(out) + '\n'); process.exit(0);
}

// ── ㉯ 마을 아이 ─────────────────────────────────────────────────────────────
function vilChild(bait, mode) {
  process.env.T1447_PERSON_GRUDGE = '1'; process.env.T1447_VALUE = 'shadow';
  if (mode === 'voff') delete process.env.T1520_PUNISH_FLOW; else process.env.T1520_PUNISH_FLOW = '1';
  Object.assign(process.env, { ENABLE_VILLAGES: '1' });
  baitHook(bait);
  const un = quiet();
  process.on('uncaughtException', fail);
  const SV = require(VFILE), G = require(GFILE);
  un();
  const out = { on: SV.T1447_GRUDGE, flow: !!SV.T1520_FLOW, vd: G.VALUE_DAYS };
  const ta = { isBlocked: () => false, fert: () => 0.5, isWater: () => false };
  const mkVil = (dbId, ccx, ccy, R, pop, founder) => {
    const T = new Set(); for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) if (dx * dx + dy * dy <= R * R) T.add((ccx + dx) + ',' + (ccy + dy));
    return { dbId, name: '시험' + dbId, ccx, ccy, _terrSet: T, npcPids: [], _houseCells: [], housesPx: [], _granList: [],
      econ: { name: '시험' + dbId, land: { size: 1000, fertility: 0.6, water: 0.3, game: 0.3, arable: 0.6 }, housing: pop, npcs: Array.from({ length: pop }, (_, i) => ({ id: i })), storage: { food: 3000, wood: 50 }, counts: { warrior: 4, hunter: 2 }, founder: founder || null } };
  };
  const players = new Map(), npcs = new Set(), calls = { raze: [], unclaim: [], loot: [], depart: [], done: [], blockG: [], offer: [] };
  const claimRows = [];
  const ci = () => G.ciBuild(claimRows, 'k' + claimRows.length + '|' + claimRows.map((r) => r.cells.length + ':' + r.vid).join(','));
  const deps = { players, npcs, moveSpeed: 64, dayPhaseRatio: 0.7, broadcast: () => {},
    t1447ClaimIdx: () => ci(), t1447Offer: (p, v) => { calls.offer.push([String(p), v, world.day]); return 'queued'; }, t1447ChiefSay: () => {}, t1447Survey: () => ({ bld: 1, hits: 5 }),
    t1447Raze: (pid, cells) => { calls.raze.push([pid, cells.length]); return { razed: 1, hits: 5, drops: 0 }; },
    t1447Unclaim: (pid, keys) => { calls.unclaim.push([pid, keys.slice()]); for (const r of claimRows) if (r.pid === pid) r.cells = r.cells.filter(([x, y]) => !keys.includes(x + ',' + y)); return { n: keys.length, split: false }; },
    t1447Loot: (pid, cells, vil, cap) => { calls.loot.push([pid, +cap.toFixed(4)]); return { items: {}, value: 0, kg: 0 }; },
    t1447Depart: (pid, v, job) => calls.depart.push([pid, job.pids.length]), t1447Done: (pid, v, job) => calls.done.push([pid, job.razed, job.unclaimed]), t1447Day: () => {}, t1447OnClaim: () => true,
    t1520Bld: (pid, cells) => { const M = new Map(); if (cells.length) M.set(cells[0], { b: 1, h: 5 }); return M; }, t1520HitMin: 0.5, t1520Present: () => false, t1520PieceAlive: () => true,
    t1520BlockG: (o, n, vid, onC, ell, why) => { calls.blockG.push([o, vid, onC, ell, why]); return ell; } };
  const world = { day: 100 }, bodyExits = new Map();
  const V1 = mkVil(1, 200, 200, 8, 60), V2 = mkVil(2, 400, 200, 8, 60, 'chiefP'), V3 = mkVil(3, 600, 200, 8, 60);
  for (const V of [V1, V2, V3]) for (let i = 0; i < 6; i++) { const pid = 'n' + V.dbId + '_' + i; players.set(pid, { pid, x: V.ccx * 32 + 16, y: V.ccy * 32 + 16, hp: 100, simJob: i < 4 ? 'warrior' : 'hunter' }); npcs.add(pid); V.npcPids.push(pid); }
  SV.__t1447.setup({ deps, villages: [V1, V2, V3], byDbId: new Map([[1, V1], [2, V2], [3, V3]]), byEcon: new Map([[V1.econ, V1], [V2.econ, V2], [V3.econ, V3]]), econV2: fakeE2, ta, world, zoneId: 'test', warCore: W, bodyExits, dayMs: 1000 });
  const sq = (x0, y0, s) => { const c = []; for (let y = y0; y < y0 + s; y++) for (let x = x0; x < x0 + s; x++) c.push([x, y]); return c; };
  const advance = () => { const d = world.day; for (const r of bodyExits.values()) if (r.ppd != null) r.L = Math.min(r.len, Math.max(0, (d - r.d0) * r.ppd)); };
  const DAY = (n, grow, pre) => { for (let i = 0; i < n; i++) { world.day++; for (const V of (grow || [])) SV.__t1447.grow(V); advance(); if (pre) pre(); SV.__t1447.day(world.day * 1000); } };
  claimRows.push({ cid: 'cA', pid: 'pA', name: 'A', kind: 'personal', state: 'active', cells: sq(209, 199, 3), vid: null });
  claimRows.push({ cid: 'cC', pid: 'pC', name: 'C', kind: 'personal', state: 'active', cells: sq(409, 199, 3), vid: null });
  ci();
  if (mode === 'voff') {   // ㉲ 끔 — 칸 수 명분 · T1447 결단 줄 · T1520 셈 0
    for (let i = 0; i < 3; i++) { world.day++; SV.__t1447.grow(V1); }
    const L = V1.econ._grudgeLand && V1.econ._grudgeLand.pA, P = SV.t1447Plan(V1, 'pA');
    out.off = { c: L ? L.c.length : 0, v: L ? (L.v == null ? null : L.v) : null, planKeys: Object.keys(P).sort(), t1520: !!P.t1520, unit: SV.t1447Unit(V1), S: SV.__t1520 ? SV.__t1520.S.landIn + SV.__t1520.S.decide : 0 };
    process.stdout.write('@@' + JSON.stringify(out) + '\n'); process.exit(0);
  }
  const S = SV.__t1520.S, fert = SV.__t1520.fertOf(V1);
  // ②a 땅 원한 — 넓힘이 실제로 막힌 날마다(그날 몫 = 막힌 칸 값 ÷ 300) · 어제 × 0.995
  const tr = [];
  let prev = 0;
  for (let i = 0; i < 6; i++) {
    const in0 = S.landIn, c0 = S.landInCells, cm = SV.__t1520.cellM(V1, 0.5);   // 그날 넓힘 앞의 칸 값(땅 크기가 날마다 바뀐다)
    DAY(1, [V1]);
    const v = G.landV(V1.econ, 'pA');
    tr.push({ d: i + 1, cells: S.landInCells - c0, cm, inflow: (S.landIn - in0) / G.VALUE_DAYS, v, pred: prev * G.DK + (S.landIn - in0) / G.VALUE_DAYS });
    prev = v;
  }
  out.a = { tr, cellM: SV.__t1520.cellM(V1, fert(210, 200)), cellAt: fert(210, 200) };
  { const g = G.landOf(V1.econ, 'pA'), f = tr.find((r) => r.cells > 0); out.f = { offers: calls.offer.filter((o) => o[0] === 'pA'), firstDay: f ? 100 + f.d : null, off: g ? g.off : null }; }
  //   넓힐 힘 안의 칸만 — 마을 셋(V3)에 사유지 칸 넷이 막혔는데 그날 넓힐 칸은 하나
  { const c0 = S.landInCells; const gB = new Map(); for (const [x, y] of sq(609, 199, 2)) gB.set(x + ',' + y, [5, { pid: 'pW', name: 'W', vid: null }]);
    SV.__t1447.blocked(V3, new Map([['590,200', 1]]), gB, 1); out.a.want1 = S.landInCells - c0; }
  // ②b 토벌 — 걸음이 이틀 넘게 걸리는 세계(하루 걸음 144px)에서 · 땅 원한을 한 번 치의 ⅓ 쯤 떼어 둘 높이에 두고(날마다 같은 높이 — 그날 막힌 값이 잊는 몫을 채운다) 날마다
  deps.moveSpeed = 0.1;
  const LA = G.landOf(V1.econ, 'pA');
  const xAt = (v) => { LA.v = v; const P = SV.__t1520.plan(V1, 'pA'); return P.t1520 ? P.t1520 : null; };
  let lo = G.TH, hi = 1; for (let i = 0; i < 80; i++) { const m = (lo + hi) / 2, X = xAt(m); if (X && X.x < X.T / 3) lo = m; else hi = m; }
  const vStar = (lo + hi) / 2; LA.v = vStar;
  const keep = () => { LA.v = vStar / G.DK; };   // 결단 앞 잊음(× 0.995)을 채워 같은 높이(그날 막힌 값이 들어오는 꼴)
  const food0 = V1.econ.storage.food, rot0 = S.rot || 0;   // ★[덧붙임 여섯 · 회부 8] 더미도 곳간처럼 썩는다 — 곳간에서 나간 것 = 가져간 것 + 썩은 것
  const tb = []; let dep = null, arr = null, home = null;
  for (let i = 0; i < 40; i++) {
    const in0 = S.foodIn;
    DAY(1, [], dep ? null : keep);
    const F = V1.econ._t1520Fund && V1.econ._t1520Fund.pA, Jb = SV.__t1447.jobs.find((j) => j.pid === 'pA' && j.vid === 1);
    tb.push([i + 1, +G.landV(V1.econ, 'pA').toFixed(5), F ? +F.bd.toFixed(5) : 0, +(S.foodIn - in0).toFixed(6), +V1.econ.storage.food.toFixed(5), Jb ? Jb.st : '-', Jb ? Jb.pids.length : 0]);
    if (Jb && !dep) dep = { d: i + 1, n: Jb.pids.length, food: Jb.t1520 && Jb.t1520.food, T: Jb.t1520 && Jb.t1520.T, len: Math.max(...Jb.len), ppd: SV.__t1447.ppd(), store: V1.econ.storage.food, rot: (S.rot || 0) - rot0 };
    if (Jb && Jb.arriveDay != null && !arr) arr = { d: i + 1, after: Jb.arriveDay - Jb.d0, freed: Jb.t1520 && Jb.t1520.freed, left: Jb.t1520 && Jb.t1520.left, work: Jb.t1520 && Jb.t1520.work, W: Jb.t1520 && Jb.t1520.W, landPaid: Jb.t1520 && Jb.t1520.landPaid };
    if (Jb && Jb.st === 'done' && !home) { home = { d: i + 1, eaten: Jb.t1520.eaten, back: Jb.t1520.back, store: V1.econ.storage.food }; break; }
  }
  const preDep = dep ? tb.slice(0, dep.d - 1) : tb;
  out.b = { vStar, tb: tb.slice(0, 40), preDep, food0, dep, arr, home, unclaim: calls.unclaim.map(([p, k]) => [p, k.length]), raze: calls.raze.slice(), fundAfter: !!(V1.econ._t1520Fund && V1.econ._t1520Fund.pA) };
  //   쉬는 날 0 — 집에 온 뒤 다시 선 위(남은 사유지 · 새로 놓은 사유지)면 더미가 0 에서 다시 차 곧 떠난다
  claimRows.push({ cid: 'cA2', pid: 'pA', name: 'A', kind: 'personal', state: 'active', cells: sq(209, 203, 2), vid: null }); ci();
  { const L = G.landOf(V1.econ, 'pA'); if (L) { L.v = 0.6; for (const [x, y] of sq(209, 203, 2)) if (!L.c.includes(x + ',' + y)) L.c.push(x + ',' + y); } }
  const d0 = world.day; let dep2 = null;
  for (let i = 0; i < 45 && !dep2; i++) { DAY(1, []); const J2 = SV.__t1447.jobs.filter((j) => j.pid === 'pA' && j.vid === 1); if (J2.length > 1) dep2 = world.day - d0; }
  out.b.again = dep2;
  // ②c 촌장(마을 둘 — 사람이 세운 마을) — 같은 셈의 비용 줄 · 먹을 것은 그날 곳간에서
  G.landOf(V2.econ, 'pC') || (V2.econ._grudgeLand = { pC: { c: sq(409, 199, 3).map(([x, y]) => x + ',' + y), d0: 1 } });
  { const L = G.landOf(V2.econ, 'pC'); L.v = 0.6; for (const [x, y] of sq(409, 199, 3)) if (!L.c.includes(x + ',' + y)) L.c.push(x + ',' + y); }
  const s2 = V2.econ.storage.food, try1 = SV.t1447ChiefRaid(2, 'pC', false), s2b = V2.econ.storage.food, go1 = SV.t1447ChiefRaid(2, 'pC', true);
  const JC = SV.__t1447.jobs.find((j) => j.pid === 'pC' && j.vid === 2);
  out.c = { try: { ok: try1.ok, fighters: try1.plan && try1.plan.fighters, labor: try1.plan && try1.plan.labor, food: try1.plan && try1.plan.food, freed: try1.plan && try1.plan.freed }, untouched: s2 === s2b, go: go1.ok, took: +(s2 - V2.econ.storage.food).toFixed(6), jobFood: JC && JC.t1520 ? +JC.t1520.food.toFixed(6) : null, auto: !!SV.__t1447.jobs.find((j) => j.pid === 'pC' && j.by === 'npc') };
  // ②d 값 단위 — 시세 다섯 배(같은 세계 · 같은 날)
  claimRows.push({ cid: 'cU', pid: 'pU', name: 'U', kind: 'personal', state: 'active', cells: sq(609, 205, 3), vid: null }); ci();
  V3.econ._grudgeLand = V3.econ._grudgeLand || {}; V3.econ._grudgeLand.pU = { c: sq(609, 205, 3).map(([x, y]) => x + ',' + y), d0: 1, v: 0.47 };
  const pick = (P) => ({ x: P.t1520.x, n: P.t1520.n, T: P.t1520.T, MB: P.t1520.MB, F: P.t1520.F, food: P.food });
  { const LU = V3.econ._grudgeLand.pU; let lo2 = G.TH, hi2 = 1; for (let i = 0; i < 80; i++) { const m = (lo2 + hi2) / 2; LU.v = m; const X = SV.__t1520.plan(V3, 'pU').t1520; if (X.x < X.T / 2) lo2 = m; else hi2 = m; } LU.v = (lo2 + hi2) / 2; }   // x 가 한 번 치의 가운데(속)인 높이
  PS = 1; const u1 = pick(SV.__t1520.plan(V3, 'pU')); PS = 5; const u5 = pick(SV.__t1520.plan(V3, 'pU')); PS = 1;
  out.d = { u1, u5 };
  // ②g 원정 중 땅 원한이 선 아래로(코너 케이스) — 떠난 다음 날 잊음 · 내놓음 꼴로 0.3 → 치지 않고 그 자리에서 걸어서 돌아온다(느린 세계 — 가는 데 며칠)
  V3.econ._grudgeLand.pU.v = 0;
  claimRows.push({ cid: 'cG', pid: 'pG', name: 'G', kind: 'personal', state: 'active', cells: sq(609, 190, 3), vid: null }); ci();
  V3.econ._grudgeLand.pG = { c: sq(609, 190, 3).map(([x, y]) => x + ',' + y), d0: 1, v: 0.9 };
  { const LG = V3.econ._grudgeLand.pG, r0 = calls.raze.length, u0 = calls.unclaim.length, st0 = V3.econ.storage.food; let jg = null, calmD = null, homeD = null;
    for (let i = 0; i < 40; i++) {
      DAY(1, [], jg ? null : () => { LG.v = 0.9; });
      jg = jg || SV.__t1447.jobs.find((j) => j.pid === 'pG' && j.vid === 3);
      if (jg && jg.st === 'go' && calmD == null) LG.v = 0.3;
      if (jg && jg.abort === 'calm' && calmD == null) calmD = i + 1;
      if (jg && jg.st === 'done') { homeD = i + 1; break; }
    }
    const R = jg && jg.t1520;
    out.g = { dep: !!jg, abort: jg ? jg.abort || null : null, calmD, homeD, arrive: jg ? (jg.arriveDay == null ? null : jg.arriveDay) : null, raze: calls.raze.slice(r0).filter(([q]) => q === 'pG').length, unclaim: calls.unclaim.slice(u0).filter(([q]) => q === 'pG').length,
      food: R ? +R.food.toFixed(6) : null, eaten: R && R.eaten != null ? +R.eaten.toFixed(6) : null, back: R && R.back != null ? +R.back.toFixed(6) : null, wFrac: R && R.wFrac != null ? +R.wFrac.toFixed(4) : null, fullWalk: R ? +(2 * R.n * R.w * G.RATION).toFixed(6) : null };
    out.g.food = R ? +((R.eaten || 0) + (R.back || 0)).toFixed(6) : null; }
  // ②e 걸어서 가는 길 — 마을 하나 가운데(200,200)와 동쪽 (208,200) 사이에 남북으로 긴 막힌 띠(x 204 ~ 207 · y 188 ~ 211) — 곧은 줄 256px · 몸 길은 띠를 돌아간다
  deps.moveSpeed = 64;   // 걸음 정본(2 m/s) — 위 ②b 의 느린 세계를 되돌린다
  SV.__t1520.dist({ ta: { isBlocked: (x, y) => x >= 204 && x <= 207 && y >= 188 && y <= 211, isWater: () => false, isRock: () => false, forestMult: () => 1, fert: () => 0.5 }, ZONE: { zoneWidth: 1200 * 32, zoneHeight: 1200 * 32 } });
  if (SV.__t1440 && SV.__t1440.boot) SV.__t1440.boot({ zoneWidth: 1200 * 32, zoneHeight: 1200 * 32 });   // ★[T1914] 길 규칙 켬 env — 꾸민 세계도 길 표 부팅을 거친다(끔 = 아무것도 안 함)
  const gs0 = G.harmOf(V1.econ, 'gS'); SV.t1520Harm(V1, 'gS', { wood: 3 }, 'gather', '통나무', 208 * 32 + 16, 200 * 32 + 16); const gS = G.harmOf(V1.econ, 'gS') - gs0;
  const lgS = SV.t1447Stat().log.filter((x) => / gS$/.test(x) && /gather/.test(x)).pop() || '', mS = /걸음 (\d+)px/.exec(lgS);
  out.e = { L: mS ? +mS[1] : null, hyp: 256, g: gS };
  process.stdout.write('@@' + JSON.stringify(out) + '\n'); process.exit(0);
}

// ── ㉰ 존 아이 ─────────────────────────────────────────────────────────────
function zoneChild(bait, mode) {
  const TMP = require('./lib-tmp').file('t1520z', '.db');
  Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(require('./lib-port').port(39870)), DB_PATH: TMP,
    ENABLE_VILLAGES: '0', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0', T1065_TOOL_GATE: '0', T1447_PERSON_GRUDGE: '1', T1447_VALUE: 'shadow' });
  if (mode === 'zoff') delete process.env.T1520_PUNISH_FLOW; else process.env.T1520_PUNISH_FLOW = '1';
  if (mode === 'zdecay') process.env.T1438_DECAY = '1';
  baitHook(bait);
  const un = quiet();
  process.on('uncaughtException', fail);
  const Zone = require(ZFILE);
  un();
  const H = Zone.__testBind(), BS = H.BUILDING_SIZE, G = H.Grudge, SV = H.SimVillages, out = { on: H.T1447_PERSON_GRUDGE, flow: !!H.T1520_ZONE, vd: G.VALUE_DAYS };
  const notes = [];
  const mkP = (id, cx, cy) => ({ pid: 'p_' + id, playerId: id, name: id, ws: { readyState: 1, send: (s) => { try { const m = JSON.parse(s); m._to = id; notes.push(m); } catch (e) {} } },
    x: cx * BS + BS / 2, y: cy * BS + BS / 2, floor: 0, inventory: {}, vp: 0, hunger: 100, thirst: 100, hp: 100, toolItems: [], tribeId: null, isDown: false, member: null });
  const mkVil = (dbId, ccx, ccy, founder) => { const T = new Set(); for (let dy = -20; dy <= 20; dy++) for (let dx = -20; dx <= 20; dx++) T.add((ccx + dx) + ',' + (ccy + dy));
    return { dbId, name: '시험' + dbId, ccx, ccy, _terrSet: T, npcPids: [], _houseCells: [], _granList: [], econ: { name: '시험' + dbId, land: { size: 300, fertility: 0.6, water: 0.3, game: 0.3 }, housing: 30, npcs: Array.from({ length: 30 }, (_, i) => ({ id: i })), storage: { food: 900 }, founder: founder || null } }; };
  const V1 = mkVil(1, 1000, 1000), V2 = mkVil(2, 1300, 1000), V3 = mkVil(3, 1000, 1300, 'chiefC');
  const world = { day: 100 };
  SV.__t1447.setup({ villages: [V1, V2, V3], byDbId: new Map([[1, V1], [2, V2], [3, V3]]), byEcon: new Map([[V1.econ, V1], [V2.econ, V2], [V3.econ, V3]]), econV2: fakeE2, world, zoneId: 'hanbando', warCore: W,
    deps: { players: H.players, npcs: H.npcs, moveSpeed: 64, dayPhaseRatio: 0.7, t1447ClaimIdx: () => H._t1447ClaimIdx(), t1447Survey: (p, c) => H._t1447Survey(p, c), t1447Offer: (p, v) => H._t1447Offer(p, v), t1447ChiefSay: (v, t) => H._t1447ChiefSay(v, t),
      t1447OnClaim: (o, x, y) => H._t1447OnClaim(o, x, y), t1520BlockG: (o, n, vid, onC, ell, why) => H._t1520BlockG(o, n, vid, onC, ell, why), t1520PieceAlive: (o, c, cl) => H._t1520PieceAlive(o, c, cl), t1520HitMin: H.PLAYER_ATTACK_COOLDOWN_MS / 1000 } });
  const body = { pid: 'npc_v1', playerId: null, name: '주민', x: 1000 * BS, y: 1000 * BS, hp: 100, isNpc: true, simVillageId: 1, floor: 0 };
  H.players.set(body.pid, body); H.npcs.add(body.pid);
  const r6 = (x) => Math.round(x * 1e6) / 1e6;
  if (mode === 'zoff') {   // ㉲ 끔 — 길 막기 한 번 0.072 · 원한 1 = 100날
    const A = mkP('oA', 1500, 1500); H.players.set(A.pid, A);
    H._t1447Hostile('oA', 'oA', 1, true);
    out.off = { g: r6(G.harmOf(V1.econ, 'oA')), unit: SV.t1447Unit(V1), flowZ: H._t1520Z.block + H._t1520Z.bldHit };
    process.stdout.write('@@' + JSON.stringify(out) + '\n'); process.exit(0);
  }
  if (mode === 'zdecay') {   // ㉱ 낡음 켬 — 움집 벽 · 다 낡은 벽
    V1._houseCells.push({ cx: 1006, cy: 1006 });
    const R = SV.__t1438.fp('house', 1006, 1006);
    const hw = H._liveBuildRow('wall', R[0] * BS, R[1] * BS, { floor: 0, side: 'N', hut: R }, 'npc_simvil_1', '시험1');
    const C = mkP('dC', 1003, 1003); H.players.set(C.pid, C);
    const u = SV.t1447Unit(V1), pf = FAKE_PRICE.food * PS;
    const h0 = G.harmOf(V1.econ, 'dC'); H._t1447BldHit(C, hw, 10, 80); const hut = G.harmOf(V1.econ, 'dC') - h0;
    const hutRaw = require(path.join(ROOT, 'server', 'hut-stages')).hutRaw(), M = SV.t1447Value(V1, hutRaw), B = SV.t1520Rebuild('hut'), k = H.Decay.kindOf('hut', null);
    out.hut = { got: r6(hut), want: r6((M + B * pf) * Math.min(10 / k.hpScale, 1) / u), wantNoLabor: r6(M * Math.min(10 / k.hpScale, 1) / u), B, M: r6(M), hpScale: k.hpScale, house: SV.t1438HouseAt(R) };
    const ow = H._liveBuildRow('wall', 1002 * BS, 1005 * BS, { floor: 0, side: 'N' }, 'npc_simvil_1', '시험1');
    const Kw = H.Decay.kindOf('wall', null), rate = H.Decay.partRate(Kw.parts[0]);
    ow.data.hp = 80; ow.data.dkT = H._t1438Now() - 0.95 / rate;   // 남은 몫 5 % 가 되는 날만큼 앞
    const hpNow = H._t1438Hp(ow).hp;
    const C2 = mkP('dC2', 1003, 1004); H.players.set(C2.pid, C2);
    const w0 = G.harmOf(V1.econ, 'dC2'); H._t1447BldHit(C2, ow, 10, 80); const old = G.harmOf(V1.econ, 'dC2') - w0;
    const Mw = SV.t1447Value(V1, H._t1447Raw('item_wall', 1));
    out.old = { got: r6(old), hpNow: +hpNow.toFixed(4), want: r6(Mw * Math.min(10, hpNow) / 80 / u), fresh: r6(Mw * 10 / 80 / u) };
    process.stdout.write('@@' + JSON.stringify(out) + '\n'); process.exit(0);
  }
  // ③a 거둔 것 — 가운데 · 가장자리 가까이 · 영토 밖 · 값 단위 다섯 배
  const u1 = SV.t1447Unit(V1);
  const take = (id, cx, cy) => { const P = mkP(id, cx, cy); H.players.set(P.pid, P); const g0 = G.harmOf(V1.econ, id); H._t1447LandTake(P, P.x, P.y, { wood: 3 }, 'gather'); return G.harmOf(V1.econ, id) - g0; };
  const near = take('gN', 1002, 1001), far = take('gF', 1017, 1009), wild = take('gW', 1021, 1000);   // 영토 밖 한 칸(마을 몸 곁 — 본 사람이 있다)
  const lg = SV.t1447Stat().log.filter((s) => / gF$/.test(s) && /gather/.test(s)).pop() || '';
  const mL = /걸음 (\d+)px/.exec(lg), from = { x: V1.ccx * BS + BS / 2, y: V1.ccy * BS + BS / 2 };
  PS = 5; const near5 = take('gN5', 1002, 1001); PS = 1;
  out.a = { near: r6(near), far: r6(far), wild: r6(wild), near5: r6(near5), Lused: mL ? +mL[1] : null, hyp: Math.round(Math.hypot(1017 * BS + BS / 2 - from.x, 1009 * BS + BS / 2 - from.y)), u1, full: r6(3 * FAKE_PRICE.wood / u1) };
  // ③b 길 막기 — 품 ÷ 300 · 주인 없는 땅 ½ · 치운 일(T1423 일감) · 돌아간 걸음(지나는 몸마다) · 치우면 멎는다
  const g1 = H._t1520BlockG('bA', 'bA', 1, true, 0.5, 'test'), g2 = H._t1520BlockG('bB', 'bB', 1, false, 0.5, 'test');
  const job = { vid: 1, len: [640, 640], hit: [{ id: 'w1', hits: 5, step: 32 }], ids: ['w1'] };
  const h3 = G.harmOf(V1.econ, 'bC'); SV.__t1520.blockLabor(job, new Map([['w1', ['bC', 'bC', true]]])); const lab = G.harmOf(V1.econ, 'bC') - h3;
  const labWant = ((2 * 640 + 2 * 640) / 64 + 2 * 32 / 64 + 5 * H.PLAYER_ATTACK_COOLDOWN_MS / 1000) / SV.__t1520.dayMin() / G.VALUE_DAYS;
  //   돌아간 걸음 — 사유지 조각(주인 bD) 이 1_2 쌍을 640px 더 돌게 했다 · 캐러밴 몸 셋이 지난다 · 사유지를 내놓으면 멎는다
  H.claims.set('dc1', { id: 'dc1', ownerPid: 'bD', ownerName: 'bD', x: 1150 * BS, y: 1000 * BS, w: BS, h: BS, kind: 'personal', state: 'active', createdAt: 0 }); H._t1447ClaimIdx();
  const old = [{ x: 0, y: 0 }, { x: 6400, y: 0 }], neu = [{ x: 0, y: 0 }, { x: 3200, y: 320 }, { x: 6400, y: 0 }];
  const RR = require(path.join(ROOT, 'server', 'road-rule')), dl = SV.__t1520.detNote({ sig: 'sigD', t1520Owner: 'bD', t1520Name: 'bD', t1520Mul: 1, t1520Claim: true, piece: { cells: [RR.K(1150, 1000)] } }, '1_2', old, neu);
  const h4 = G.harmOf(V1.econ, 'bD'); SV.__t1520.detDay(); SV.__t1520.pass(V1, V2, V1, 3); const det1 = G.harmOf(V1.econ, 'bD') - h4;
  const detWant = 3 * SV.__t1520.tau(dl) / G.VALUE_DAYS;
  H.claims.delete('dc1'); H._t1447ClaimIdx();
  const h5 = G.harmOf(V1.econ, 'bD'); SV.__t1520.detDay(); SV.__t1520.pass(V1, V2, V1, 3); const det2 = G.harmOf(V1.econ, 'bD') - h5;
  out.b = { g1: G.harmOf(V1.econ, 'bA'), g2: G.harmOf(V1.econ, 'bB'), want1: 0.5 / G.VALUE_DAYS, lab, labWant, dl: +dl.toFixed(3), det1, detWant, det2, left: SV.__t1520.det.size };
  // ③c 마을 벽(낡음 끔 — 저장 체력) · 땅 원한은 거래를 안 막고 · 들면 지운다
  const C = mkP('cC', 1003, 1003); H.players.set(C.pid, C);
  const wall = H._liveBuildRow('wall', 1001 * BS, 1001 * BS, { floor: 0, side: 'N' }, 'npc_simvil_1', '시험1');
  const hb0 = G.harmOf(V1.econ, 'cC'); H._t1447BldHit(C, wall, 10, 80);
  out.c = { dg: r6(G.harmOf(V1.econ, 'cC') - hb0), want: r6(SV.t1447Value(V1, H._t1447Raw('item_wall', 1)) * 10 / 80 / u1), B: SV.t1520Rebuild('wall') };
  const E = mkP('eE', 1500, 1500); H.players.set(E.pid, E);
  H.claims.set('ec1', { id: 'ec1', ownerPid: 'eE', ownerName: 'eE', x: 979 * BS, y: 1000 * BS, w: BS, h: BS, kind: 'personal', state: 'active', createdAt: 0 }); H._t1447ClaimIdx();
  V1.econ._grudgeLand = V1.econ._grudgeLand || {}; V1.econ._grudgeLand.eE = { c: ['979,1000'], d0: 100, v: 0.7 };
  const tradeE = H._t1447TradeErr(E, 1), casusE = SV.t1447Casus(V1, 'eE').ok;
  const jE = H.Membership.seatByInvite(E, 1);
  out.d = { tradeE: tradeE || null, casusE, joinE: jE.ok, landAfter: !!G.landOf(V1.econ, 'eE') };
  process.stdout.write('@@' + JSON.stringify(out) + '\n'); process.exit(0);
}

function run(kind, bait, mode) {
  const r = spawnSync(process.execPath, [__filename, '--' + kind, bait || '-', mode || '-'], { encoding: 'utf8', timeout: 240000, maxBuffer: 64 * 1024 * 1024, env: Object.assign({}, process.env) });
  const line = String(r.stdout || '').split('\n').find((l) => l.startsWith('@@'));
  if (!line) return { err: `아이 출력 없음(rc ${r.status}) ${String(r.stderr || '').slice(-600)}` };
  return JSON.parse(line.slice(2));
}
//   판정 줄(본 판 · 미끼 판이 같은 술어를 부른다)
const J = {
  sign: (c) => c.sign.gLup > 0 && c.sign.wUp < 0 && c.sign.piUp < 0 && c.sign.wallUp < 0 && c.sign.Nup > 0 && c.sign.freeDown < 0,
  cont: (c) => Object.values(c.cont).every(([j0, jz]) => jz <= j0 / 10 + 1e-12),
  line: (c) => c.line.below === 0 && c.line.at === 0 && c.line.above <= 1e-6 * c.line.T && c.line.ramp.every((r, i, A) => i === 0 || r[1] >= A[i - 1][1] - 1e-12),
  g2: (c) => c.g2.dist < 0 && c.g2.price > 0 && c.g2.labor < 0 && c.g2.atZ === 0 && c.g2.nearZ > 0 && c.g2.far === 0 && Math.abs(c.g2.z - 5 * 8 / 2) < 1e-12 && c.g2.jump[1] <= c.g2.jump[0] / 3 + 1e-12,
  land: (c, G) => Math.abs(c.land.v1 - 0.1) < 1e-12 && Math.abs(c.land.v2 - 0.1 * 0.995) < 1e-12 && c.land.v3 === 1 && c.land.f1 > 0.01 && c.land.f2 >= 0.01 && c.land.f3 === 0 && Math.abs(c.land.small - 0.001 * (1 - Math.pow(0.995, 5)) / 0.005) < 1e-12 && c.land.low[0] === false && c.land.high[0] === true && c.land.high[3] === 9,
  bld: (c) => Math.abs(c.bld[0] - 9) < 1e-12 && Math.abs(c.bld[1] - 5) < 1e-12 && c.bld[2] === 0,
  vA: (v) => { const t = v.a.tr; return t.length === 6 && t.some((r) => r.cells > 0) && t.every((r) => Math.abs(r.v - r.pred) < 1e-12 && (r.cells === 0 || Math.abs(r.inflow - r.cells * r.cm / v.vd) < 1e-12)) && v.a.want1 === 1; },
  vB: (v) => { const b = v.b; const pd = b.preDep; return !!(b.dep && pd.length >= 1 && pd.every((r, i) => r[2] > 0 && (i === 0 || r[2] > pd[i - 1][2]) && r[3] > 0) && b.dep.n >= 1 && Math.abs((b.food0 - b.dep.store) - b.dep.food - (b.dep.rot || 0)) < 1e-6 &&
    b.arr && b.arr.after >= Math.ceil(b.dep.len / b.dep.ppd) && b.arr.after >= 2 && b.arr.freed === 9 && b.arr.left === 0 && b.arr.work > 0 && b.arr.landPaid > 0 &&
    b.home && Math.abs((b.home.eaten + b.home.back) - b.dep.food) < 1e-9 && Math.abs((b.home.store - b.dep.store) - b.home.back) < 1e-9 && !b.fundAfter && b.again != null && b.again <= 3); },
  vC: (v) => v.c.try.ok && v.c.try.fighters >= 1 && v.c.try.labor > 0 && v.c.untouched && v.c.go && v.c.took > 0 && Math.abs(v.c.took - v.c.jobFood) < 1e-9 && !v.c.auto,
  vD: (v) => ['x', 'n', 'T', 'MB', 'F', 'food'].every((k) => Math.abs(v.d.u1[k] - v.d.u5[k]) <= 1e-9 * Math.max(1, Math.abs(v.d.u1[k]))) && v.d.u1.T > 0 && v.d.u1.x > 0 && v.d.u1.x < v.d.u1.T,
  zA: (z) => z.a.near > 0 && z.a.far > 0 && z.a.far < z.a.near && z.a.near <= z.a.full + 1e-12 && z.a.wild === 0 && Math.abs(z.a.near5 - z.a.near) < 1e-9,
  vE: (v) => v.e.L != null && v.e.L > v.e.hyp * 1.5 && v.e.g > 0,
  vF: (v) => v.f.firstDay != null && v.f.offers.length === 1 && v.f.offers[0][2] === v.f.firstDay && v.f.off === v.f.firstDay,
  vG: (v) => v.g.dep && v.g.abort === 'calm' && v.g.calmD != null && v.g.homeD != null && v.g.arrive == null && v.g.raze === 0 && v.g.unclaim === 0 && v.g.wFrac > 0 && v.g.wFrac < 1 && v.g.eaten > 0 && v.g.eaten < v.g.fullWalk && v.g.back > 0,
  zB: (z) => Math.abs(z.b.g1 - z.b.want1) < 1e-12 && Math.abs(z.b.g2 - z.b.want1 / 2) < 1e-12 && Math.abs(z.b.lab - z.b.labWant) < 1e-12 && z.b.dl > 0 && z.b.det1 > 0 && Math.abs(z.b.det1 - z.b.detWant) < 1e-12 && z.b.det2 === 0 && z.b.left === 0,
  zC: (z) => Math.abs(z.c.dg - z.c.want) < 1e-9 && z.c.B === 0,
  zD: (z) => z.d.tradeE === null && z.d.casusE === true && z.d.joinE && !z.d.landAfter,
  dHut: (d) => d.hut.B === 4 && Math.abs(d.hut.got - d.hut.want) < 1e-9 && d.hut.want > d.hut.wantNoLabor,
  dOld: (d) => d.old.hpNow < 10 && Math.abs(d.old.got - d.old.want) < 1e-9 && d.old.got < d.old.fresh,
};
function main() {
  let pass = 0, fail = 0;
  const ok = (c, name, detail) => { if (c) { pass++; console.log(`  ✓ ${name}${detail ? ' — ' + detail : ''}`); } else { fail++; console.log(`  ✗ ${name}${detail ? ' — ' + detail : ''}`); } };
  const safe = (f, x) => { try { return !!f(x); } catch (e) { return false; } };
  console.log('[㉮ 셈 — grudge.js · 켬]');
  const c = run('calc');
  if (c.err || !c.flow) { for (const n of ['①a', '①b', '①c', '①d', '①e', '①f']) ok(false, `${n} 셈`, c.err || '손잡이가 안 선다(옛 코드)'); }
  else {
    ok(safe(J.sign, c), '①a 부호 — 막힌 값 ↑ x ↑ · 거리 ↑ x ↓ · 상대의 힘 ↑ x ↓ · 벽(할 일) ↑ x ↓ · 남는 일손 ↑ x ↑ · 풀 것 ↓ x ↓', `바탕 g_L ${c.base.gL.toFixed(5)} · x ${c.base.x.toFixed(5)}/${c.base.T.toFixed(4)} · ${JSON.stringify(c.sign)}`);
    ok(safe(J.cont, c), '①b 튀는 자리 0 — 입력 여섯마다 가장 큰 걸음의 칸을 네 번 확대(400 칸씩)하면 걸음이 1/10 밑으로 준다(계단이면 그대로)', JSON.stringify(c.cont));
    ok(safe(J.line, c), '①c 선 앞뒤 — 바로 아래 0 · 선 0 · 바로 위(+1e-7) ≈ 0 · 위로 갈수록 이어서 는다(줄지 않는다)', `아래 ${c.line.below} · 선 ${c.line.at} · 위 ${c.line.above} · 오름 ${JSON.stringify(c.line.ramp.slice(0, 8))}`);
    ok(safe(J.g2, c), '①d 덧붙임 둘 — 거리 ↑ 값 ↓ · 물건 값 ↑ 값 ↑ · 일손 값 ↑ 값 ↓ · 0 이 되는 걸음 = 값 × 짐 ÷ (2 × 일손 값) · 그 둘레 이어짐', JSON.stringify(c.g2));
    ok(safe(J.land, c), '①e 땅 원한 장부 — 어제 × 0.995 + 그날 몫 · 1 에서 자름 · 하루 몫이 0.01 보다 작아도 막는 동안 쌓이고 그친 뒤 0.01 밑이면 0 · 명분 = 값 ≥ 0.45(막힌 칸 여섯에 값 0.3 → 없음 · 한 칸에 0.46 → 있음)', JSON.stringify(c.land));
    ok(safe(J.bld, c), '①f 친 건물 = (재료 + 다시 짓는 품 × 사람-날 값) × 깎은 몫 — (10 + 4 × 2) × ½ = 9', JSON.stringify(c.bld));
  }
  console.log('\n[㉯ 마을 — 땅 원한 · 쌓기 · 토벌 · 촌장 · 값 단위]');
  const v = run('vil');
  if (v.err || !v.flow) ok(false, '②a ~ ②d 마을 아이', v.err || '손잡이가 안 선다(옛 코드)');
  else {
    ok(safe(J.vA, v), '②a 땅 원한 — 넓힘이 막힌 날마다 그날 막힌 칸 값 ÷ 300(어제 × 0.995) · 넓힐 힘 안의 칸만(넷 막혀도 그날 하나)', `칸 값 ${v.a.cellM.toFixed(6)} · ${JSON.stringify(v.a.tr.map((r) => [r.d, r.cells, +r.v.toFixed(7)]))} · want 1 → ${v.a.want1}`);
    const b = v.b;
    ok(safe(J.vB, v), '②b 토벌 = 쌓기 — 날마다 먹을 것이 곳간 → 더미(떠나기 전 날마다 는다) · 한 번 치가 차면 떠남 · 걸어서 닿음(이틀 넘게 · 가는 날 ≥ 길 ÷ 하루 걸음) · 한 일만큼 아홉 칸 다 풂 · 땅 원한 내림 · 남은 먹을 것 곳간으로 · 다시 선 위면 사흘 안에 또(쉬는 날 = 더미가 다시 차는 날)',
      `높이 ${b.vStar.toFixed(5)} · 떠남 ${JSON.stringify(b.dep)} · 닿음 ${JSON.stringify(b.arr)} · 집 ${JSON.stringify(b.home)} · 다시 ${b.again}날 · 날별[날 · 원한 · 더미 · 그날 덜어 낸 먹을 것 · 곳간 · 일감] ${JSON.stringify(b.tb.slice(0, 8))}`);
    ok(safe(J.vC, v), '②c 촌장 — 같은 셈의 비용 줄(누르기 전 곳간 그대로) · 보내면 그날 곳간에서 한 번 치 · 저절로 0', JSON.stringify(v.c));
    ok(safe(J.vD, v), '②d 값 단위 — 시세 다섯 배여도 x · 몸 수 · 한 번 치 · 한계편익 · 흐름 · 먹을 것이 같다', JSON.stringify(v.d));
    ok(safe(J.vE, v), '②e 거둔 자리까지 걸어서 가는 길 — 막힌 띠를 돌아간 몸 길(곧은 줄 256px 의 1.5 배 넘게)로 잰다', JSON.stringify(v.e));
    ok(safe(J.vF, v), '②f 처음 막힌 날 가입을 권한다 — 한 번 · 그날(그날 몫이 장부를 먼저 세워도)', JSON.stringify(v.f));
    ok(safe(J.vG, v), '②g 원정 중 땅 원한이 선 아래로 — 치지 않고(부숨 · 풂 0) 그 자리에서 걸어서 돌아온다 · 먹은 몫 = 간 몫만큼(다 걸은 몫보다 작다) · 남은 것은 곳간으로', JSON.stringify(v.g));
  }
  console.log('\n[㉰ 존 — 거둔 것 · 길 막기 · 마을 벽 · 문]');
  const z = run('zone');
  if (z.err || !z.flow) ok(false, '③ 존 아이', z.err || '손잡이가 안 선다(옛 코드)');
  else {
    ok(safe(J.zA, z), '③a 거둔 것 — 가운데 > 가장자리(멀수록 오가는 품만큼 작다) · 영토 밖 0 · 시세 다섯 배여도 같은 원한', JSON.stringify(z.a));
    ok(safe(J.zB, z), '③b 길 막기 — 품 0.5사람-날 ÷ 300(주인 없는 땅 ½ · 0.072 아님) · 치운 일 = 왕복 걸음 + 친 시간 · 돌아간 걸음 = 몸 셋 × 더 걸은 품 · 사유지를 내놓으면 멎는다', JSON.stringify(z.b));
    ok(safe(J.zC, z), '③c 마을 벽 — 깎은 몫(10/80) × 재료 값 ÷ 원한 1 의 값(300날) · 벽은 짓는 시간이 코드에 없어 품 0(회부)', JSON.stringify(z.c));
    ok(safe(J.zD, z), '③d 땅 원한(0.7)은 명분만 세운다 — 거래는 받는다 · 들면 지워진다', JSON.stringify(z.d));
  }
  console.log('\n[㉱ 낡음 켬 — 움집 벽 · 다 낡은 벽]');
  const dz = run('zone', '-', 'zdecay');
  if (dz.err || !dz.flow) ok(false, '④ 낡음 켬 존 아이', dz.err || '손잡이가 안 선다(옛 코드)');
  else {
    ok(safe(J.dHut, dz), '④a 움집 벽을 치면 그 집 — (재료 + 다시 짓는 품 넷 × 식량 값) × (친 힘 ÷ 뼈대 체력)', JSON.stringify(dz.hut));
    ok(safe(J.dOld, dz), '④b 다 낡은 벽(남은 몫 5 %) — 남은 체력까지만(새 벽의 몫보다 작다)', JSON.stringify(dz.old));
  }
  console.log('\n[㉲ 끔]');
  const zo = run('zone', '-', 'zoff'), vo = run('vil', '-', 'voff');
  ok(!zo.err && !vo.err && !zo.flow && !vo.flow && zo.vd === 100 && vo.vd === 100 && zo.off.g === 0.072 && Math.abs(zo.off.unit - 100 * FAKE_PRICE.food) < 1e-9 && zo.off.flowZ === 0 && vo.off.c > 0 && vo.off.v === null && !vo.off.t1520 && vo.off.S === 0,
    '⑤ 손잡이 끔 — 원한 1 = 100날 · 길 막기 한 번 0.072 · 칸 수 명분(값 칸 없음) · T1520 셈 0', zo.err || vo.err || JSON.stringify({ z: zo.off, v: vo.off }));

  console.log('\n[미끼 스물 — 사본마다 자리 꼭 한 번 · 빨강 줄]');
  const B = (name, kind, mode, red) => {
    const r = run(kind, name, mode);
    const n = (() => { const b = BAITS[name]; let src = ''; try { src = require('fs').readFileSync(b.file, 'utf8'); } catch (e) { return 0; } return LB.count(src, b.at[0]); })();
    let isRed = false, why = '';
    try { isRed = !r.err && !r.baitErr && red(r); why = r.err || r.baitErr || ''; } catch (e) { why = e.message; }
    return { n, red: n === 1 && isRed, why: why ? ' · ' + String(why).slice(0, 200) : '' };
  };
  let b;
  b = B('jump', 'calc', '-', (r) => !J.line(r)); ok(b.red, '미끼 선을 넘는 순간 한꺼번에 떠나는(다 되찾으려는) 사본 → ①c 빨강', `바꾼 자리 ${b.n}${b.why}`);
  b = B('nodist', 'calc', '-', (r) => !(r.sign.wUp < 0)); ok(b.red, '미끼 걸음을 안 세는 사본 → ①a 거리 줄 빨강', `바꾼 자리 ${b.n}${b.why}`);
  b = B('nolabor', 'zone', 'zdecay', (r) => !J.dHut(r)); ok(b.red, '미끼 건물 값에서 다시 짓는 품을 뺀 사본 → ④a 빨강', `바꾼 자리 ${b.n}${b.why}`);
  b = B('cells', 'calc', '-', (r) => !J.land(r)); ok(b.red, '미끼 땅 명분을 칸 수로 세는 사본 → ①e 빨강', `바꾼 자리 ${b.n}${b.why}`);
  b = B('offdiff', 'zone', 'zoff', (r) => !(r.vd === 100 && Math.abs(r.off.unit - 100 * FAKE_PRICE.food) < 1e-9)); ok(b.red, '미끼 끔에서 한 칸 다른 사본(원한 1 = 101날) → ⑤ 빨강', `바꾼 자리 ${b.n}${b.why}`);
  b = B('frac30', 'vil', '-', (r) => !(r.b.arr && r.b.arr.freed === 9)); ok(b.red, '미끼 박은 몫(30 %)만큼 푸는 사본 → ②b 빨강(아홉 칸이 아니라 셋)', `바꾼 자리 ${b.n}${b.why}`);
  b = B('rest', 'vil', '-', (r) => !(r.b.again != null && r.b.again <= 3)); ok(b.red, '미끼 쉬는 날을 수(40날)로 세는 사본 → ②b 빨강', `바꾼 자리 ${b.n}${b.why}`);
  b = B('teleport', 'vil', '-', (r) => !(r.b.arr && r.b.dep && r.b.arr.after >= Math.ceil(r.b.dep.len / r.b.dep.ppd))); ok(b.red, '미끼 토벌대가 그날 닿는(순간 이동) 사본 → ②b 빨강', `바꾼 자리 ${b.n}${b.why}`);
  b = B('flat', 'zone', '-', (r) => !(r.a.far < r.a.near)); ok(b.red, '미끼 영토 안이면 어디든 같은 값을 쌓는 사본 → ③a 빨강', `바꾼 자리 ${b.n}${b.why}`);
  b = B('straight', 'vil', '-', (r) => !J.vE(r)); ok(b.red, '미끼 곧은 줄(직선거리)로 세는 사본 → ②e 빨강', `바꾼 자리 ${b.n}${b.why}`);
  b = B('outside', 'zone', '-', (r) => r.a.wild > 0); ok(b.red, '미끼 영토 밖에서 쌓이는 사본 → ③a 빨강', `바꾼 자리 ${b.n}${b.why}`);
  b = B('count', 'zone', '-', (r) => !(Math.abs(r.b.g1 - r.b.want1) < 1e-12)); ok(b.red, '미끼 길 막기를 횟수(0.072)로 쌓는 사본 → ③b 빨강', `바꾼 자리 ${b.n}${b.why}`);
  b = B('nodetour', 'zone', '-', (r) => !(r.b.det1 > 0)); ok(b.red, '미끼 돌아간 걸음을 안 세는 사본 → ③b 빨강', `바꾼 자리 ${b.n}${b.why}`);
  b = B('stillblock', 'zone', '-', (r) => r.b.det2 > 0); ok(b.red, '미끼 치운 뒤에도 계속 쌓이는 사본 → ③b 빨강', `바꾼 자리 ${b.n}${b.why}`);
  b = B('nocalm', 'vil', '-', (r) => !J.vG(r)); ok(b.red, '미끼 원정 중 선 아래로 내려가도 그대로 가서 치는 사본 → ②g 빨강', `바꾼 자리 ${b.n}${b.why}`);
  b = B('nooffer', 'vil', '-', (r) => !J.vF(r)); ok(b.red, '미끼 켬에서 처음 막힌 날을 못 알아보는(권하지 않는) 사본 → ②f 빨강', `바꾼 자리 ${b.n}${b.why}`);
  b = B('wantall', 'vil', '-', (r) => !(r.a.want1 === 1)); ok(b.red, '미끼 넓힐 힘 밖의 칸(넓힐 힘이 없는 칸)에도 쌓는 사본 → ②a 빨강', `바꾼 자리 ${b.n}${b.why}`);
  b = B('joinkeep', 'zone', '-', (r) => r.d.landAfter); ok(b.red, '미끼 가입해도 땅 원한이 안 지워지는 사본 → ③d 빨강', `바꾼 자리 ${b.n}${b.why}`);
  b = B('landtrade', 'zone', '-', (r) => r.d.tradeE !== null); ok(b.red, '미끼 땅 원한이 거래를 막는 사본 → ③d 빨강', `바꾼 자리 ${b.n}${b.why}`);
  b = B('nodecay', 'zone', 'zdecay', (r) => !J.dOld(r)); ok(b.red, '미끼 낡음을 안 읽는(새 벽처럼 값 매기는) 사본 → ④b 빨강', `바꾼 자리 ${b.n}${b.why}`);
  console.log(`\n결과: ${pass} 통과 · ${fail} 실패`);
  process.exit(fail ? 1 : 0);
}

if (process.argv[2] === '--calc') calcChild(process.argv[3]);
else if (process.argv[2] === '--vil') vilChild(process.argv[3], process.argv[4]);
else if (process.argv[2] === '--zone') zoneChild(process.argv[3], process.argv[4]);
else main();

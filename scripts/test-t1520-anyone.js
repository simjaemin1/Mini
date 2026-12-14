// @regress
// @bait 8
// === scripts/test-t1520-anyone.js — T1520 덧붙임 여섯(12-01 · PM 결정 회부 1 · 7 · 8): 토벌에는 누구나 · 드는 값이 가장 작은 몸부터 · 굶는 마을은 덜 나선다 · 더미도 썩는다 · 다시 짓는 품의 표 ==================
// 정본 `설계/설계_T1520_토벌흐름.md` §8 · 운영 함수 그대로(사본 0). 날짜 · 벽시계 0(날 = 꾸민 세계 날). 손잡이 `T1520_PUNISH_FLOW`(+ `T1447_PERSON_GRUDGE`).
//   몸 하나의 하루 값 c = 하루 버는 값 e(econ 직업 가치표 `_needValueOf` × 솜씨 배수 ÷ 식량 값) + 다칠 위험의 값(π · H ÷ 밖에 있는 날) ÷ 싸움 힘 s(그 마을 가운데 = 1).
//   ㉮ 셈(`server/grudge.js` 순수):
//      ①a 일손 값 ↑ → 그 몸이 뒤로 · 값이 같으면 명부 차례 · 직업은 셈에 안 든다
//      ①b 싸움 힘 ↑ → 그 몸이 앞으로(위험이 있을 때) · 위험이 0 이면 힘은 차례를 안 바꾼다
//      ①c 먹을 것 ↓(κ ↓ — 오늘 먹을 것이 귀하다) → 나서는 몸 ↓ · 떼어 둘 몸-날 x ↓ · κ 0 이면 안 떼어 둔다
//      ①d 튀는 자리 0 — 입력(κ · 몸값 · 힘 · 위험 · 흐름)마다 가장 큰 걸음의 칸을 네 번 확대하면 걸음이 1/10 밑으로(x · n* 둘 다)
//      ①e 몸이 다 같고(값 1 · 힘 1) 위험 0 이면 종전 셈 그대로(n* = √(F·W ÷ 2w(1 + r)) · x 같음)
//   ㉯ 마을 아이(villages.js 그대로 · 꾸민 마을 · 켬):
//      ②a 누구나 — 전사 · 사냥꾼이 없는 마을도 나선다 · 가장 싼 몸(나무꾼)이 걸어간다 · 일감에 간 몸 직업 · 그 마을 그날 일손(몸 넷 · 버는 값 합)이 적힌다
//      ②b 가장 싼 몸부터 — 전사 · 사냥꾼 · 농부 · 어부 · 나무꾼 마을에서 차례 = 버는 값 차례 · 통나무 값을 네 배로 하면 나무꾼이 뒤로 · 주인이 곁(위험)이면 싸움 힘 차례(전사 먼저 — 값이 그렇게 낸다)
//      ②c 굶는 마을 — 곳간 0 이면 더미가 안 차 안 나선다(스무 날) · 곳간이 줄수록 x 가 준다(부호 — 예비의 두 배 · 한 배 · 반 · 1/10)
//      ②d 값 단위 — 시세 다섯 배여도 차례 · x · n* · 한 번 치 · 한계편익이 같다 · 싸움 솜씨 열 배여도 같다
//      ②e 더미 썩음 — 하루에 econ 부패 정본(`tickDecay` · 가짜 마을)이 그 날치 곳간 식량에 거는 몫만큼 · 몸-날 장부도 같은 몫 · 넘치는 곳간(120날치)은 더 빨리
//      ②f 다시 짓는 품의 표 — 공정 표가 있는 건물 = 단계 수 ÷ 하루 단계 · 없는 건물 = 0(품 없음 — 재료 값만)
//      ②g 보낼 몸 = 더미가 덮는 데까지(⌊n*⌋) — n* 의 끝수가 반을 넘어도 올리지 않는다 · 걸음 + 할 일을 다 덮어 사유지를 다 푼다 · 덜 걸은 몫은 곳간으로
//   ㉲ 끔 — 종전 뽑기(전사 · 사냥꾼만) · T1520 셈 0
//   미끼 여덟(파일 안 · 자리 꼭 한 번 · 빨강 줄 단언) — 카드 덧붙임 여섯의 다섯(전사 · 사냥꾼만 · 직업 순서를 박음 · 굶는 마을도 나섬 · 더미 안 썩음 · 끔에서 한 칸 다름) + 힘을 안 읽음 · 품 표 빠짐 · 몸 수를 올림.
// 실행: node scripts/test-t1520-anyone.js
'use strict';
if (require.main === module) require('./lib-port').noCentral();
const path = require('path');
const { spawnSync } = require('child_process');
const LB = require('./lib-bait');
const ROOT = path.join(__dirname, '..');
const VFILE = path.join(ROOT, 'server', 'villages.js'), GFILE = path.join(ROOT, 'server', 'grudge.js');
const W = require(path.join(ROOT, 'sim', 'war-core'));
const BAITS = {
  warhunt: { file: VFILE, at: ['    if (!p || p._muster || p._bxExit || p.isDown || !(p.hp > 0) || p._t1423W != null || p.simCaravan) continue;\n    out.push(p);', "    if (!p || p._muster || p._bxExit || p.isDown || !(p.hp > 0) || p._t1423W != null || p.simCaravan) continue;\n    if (p.simJob !== 'warrior' && p.simJob !== 'hunter') continue;   // 미끼 — 전사 · 사냥꾼만\n    out.push(p);"] },
  jobrank: { file: VFILE, at: ['  const sorted = X.order.map((i) => pool[i]), go = sorted.slice(0, nGo);', "  const sorted = pool.slice().sort((a, b) => ((b.simJob === 'warrior') - (a.simJob === 'warrior')) || ((b.simJob === 'hunter') - (a.simJob === 'hunter'))), go = sorted.slice(0, nGo);   // 미끼 — 직업 순서를 박는다(전사 → 사냥꾼 → 그 밖)"] },
  starve: { file: VFILE, at: ['kap: (base > 0 && now > 0) ? base / now : 1,', 'kap: 1,   /* 미끼 — 오늘 먹을 것이 귀해도 앞날을 그대로 센다(굶는 마을도 나선다) */'] },
  norot: { file: VFILE, at: ['const lost = f.food * q; f.food -= lost;', 'const lost = 0 * f.food * q; f.food -= lost;   /* 미끼 — 더미가 안 썩는다 */'] },
  offdiff: { file: VFILE, at: ['  const bodies = _t1104Draft(vil, T1447_FIGHT_MAX).filter((p) => p._t1423W == null && !p.simCaravan);', '  const bodies = _t1520Pool(vil).slice(0, T1447_FIGHT_MAX);   // 미끼 — 끔에서도 누구나(한 칸 다르다)'] },
  nopower: { file: GFILE, at: ['  return s > 0 ? ee + (pi < 1 ? pi : 1) * H / (s * t1) : Infinity;', '  return ee + (pi < 1 ? pi : 1) * H / t1;   // 미끼 — 싸움 힘을 안 읽는다'] },
  notable: { file: VFILE, at: ["  ['well', () => require('./well-stages').WELL_STAGES],", "  ['well', () => []],   // 미끼 — 우물의 공정 표가 빠진다"] },
  roundup: { file: VFILE, at: ['Math.max(1, Math.min(pool.length, Math.floor(X.n + 1e-12)))', 'Math.max(1, Math.min(pool.length, Math.round(X.n)))   /* 미끼 — 몸 수를 반올림(더미보다 많이 보낸다) */'] },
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
//   꾸민 값표(그림자 값 자리) — `PS` = 값 단위 배수(②d)
const FAKE_PRICE = { food: 2, wood: 1, stone: 0.5, meat: 3, hide: 0.5, fish: 2.5, weapon: 6, tool: 4, vegetable: 1.2, herb: 1, ore: 1 };
let PS = 1, WOODX = 1;
const fakeE2 = { shadowPricesOf: (e, keys) => { const o = {}; for (const k of keys) o[k] = (FAKE_PRICE[k] || 0) * PS * (k === 'wood' ? WOODX : 1); return o; }, computeShadowPrices: () => { const o = {}; for (const k in FAKE_PRICE) o[k] = FAKE_PRICE[k] * PS * (k === 'wood' ? WOODX : 1); return o; } };
const quiet = () => { const _log = console.log; console.log = () => {}; console.warn = () => {}; console.error = () => {}; return () => { console.log = _log; }; };
const fail = (e) => { process.stdout.write('@@' + JSON.stringify({ err: String(e && e.stack).slice(0, 900) }) + '\n'); process.exit(4); };

// ── ㉮ 셈 아이 ─────────────────────────────────────────────────────────────
function calcChild(bait) {
  process.env.T1447_PERSON_GRUDGE = '1'; process.env.T1520_PUNISH_FLOW = '1';
  baitHook(bait);
  process.on('uncaughtException', fail);
  const G = require(GFILE), out = { flow: G.FLOW };
  const pRel = (dq) => 1 + dq / 40;
  const B0 = [{ e: 1.1, s: 1 }, { e: 0.4, s: 0.6 }, { e: 0.7, s: 1.6 }, { e: 0.9, s: 0.9 }, { e: 1.6, s: 2.2 }, { e: 0.4, s: 1.2 }];
  const base = { gL: 0.6, gH: 0.05, vd: G.VALUE_DAYS, dk: G.DK, H: 365, W: 0.6, w: 0.02, r: G.RATION, pi: 0, N: 30, pRel, fund: 0, kap: 1 };
  const X = (o, B) => { const q = Object.assign({}, base, o || {}); q.bodies = B || B0; q.nMax = q.bodies.length; return G.t1520X(q); };
  //   바탕 높이 — x 가 한 번 치의 가운데(속)
  let a = G.TH, b = 1; for (let i = 0; i < 200; i++) { const m = (a + b) / 2, q = X({ gL: m }); if (q.x < q.T / 2) a = m; else b = m; }
  base.gL = (a + b) / 2;
  const x0 = X(); out.base = { gL: base.gL, x: x0.x, T: x0.T, n: x0.n, MB: x0.MB, order: x0.order, cs: x0.cs };
  //   ①a 일손 값 ↑ → 뒤로 · 같은 값은 명부 차례 · 몸마다 값을 조금씩 올리며 자리를 본다
  const rank = (ord, i) => ord.indexOf(i);
  const up = []; for (const i of [1, 2, 3]) { const B = B0.map((q) => Object.assign({}, q)); const r0 = rank(X({}, B).order, i); B[i].e = B[i].e + 0.35; const r1 = rank(X({}, B).order, i); up.push([i, r0, r1]); }
  const tie = X({}, [{ e: 0.5, s: 1 }, { e: 0.5, s: 1 }, { e: 0.5, s: 1 }]).order;
  out.a = { up, tie, first: x0.order[0] };
  //   ①b 싸움 힘 ↑ → 앞으로(위험 있을 때) · 위험 0 이면 힘이 차례를 안 바꾼다
  const BP = [{ e: 0.5, s: 0.5 }, { e: 0.5, s: 1.5 }, { e: 0.5, s: 1.0 }, { e: 0.5, s: 0.8 }];
  const pOrd = X({ pi: 0.001 }, BP).order, zOrd = X({ pi: 0 }, BP).order;
  const BP2 = BP.map((q) => Object.assign({}, q)); BP2[0].s = 3; const pOrd2 = X({ pi: 0.001 }, BP2).order;
  const zero = X({ pi: 0.001 }, [{ e: 0.5, s: 0 }, { e: 0.9, s: 1 }]).order;
  out.b = { pOrd, zOrd, pOrd2, zero };
  //   ①c 먹을 것 ↓(κ ↓) → n* ↓ · x ↓ · κ 0 → 안 떼어 둔다
  //   (한 번 치가 큰 자리 — 원한 0.9 · 할 일 6 몸-날: 몸이 여럿 나설 만한 곳에서 κ 를 내린다)
  const ks = [1.6, 1, 0.6, 0.33, 0.1, 0].map((k) => { const q = X({ kap: k, gL: 0.9, W: 6 }); return [k, q.n, q.x, q.MB]; });
  out.c = { ks, x0: X({ kap: 0, fund: 0.3 }).x };
  //   ①d 튀는 자리 0
  const sweep = (fn, lo, hi, n) => { let mx = -1, at = lo, prev = null; for (let i = 0; i <= n; i++) { const v = lo + (hi - lo) * i / n, y = fn(v); if (prev != null && Math.abs(y - prev) > mx) { mx = Math.abs(y - prev); at = v - (hi - lo) / n; } prev = y; } return { mx, a: at, b: at + (hi - lo) / n }; };
  const zoom = (fn, lo, hi) => { let r = sweep(fn, lo, hi, 400); const j0 = r.mx; for (let z = 0; z < 4; z++) r = sweep(fn, r.a, r.b, 400); return [j0, r.mx]; };
  const withE = (k, v) => { const B = B0.map((q) => Object.assign({}, q)); B[k].e = v; return B; };
  const withS = (k, v) => { const B = B0.map((q) => Object.assign({}, q)); B[k].s = v; return B; };
  //   (몸이 여럿 나서고 x 가 한 번 치 속에 있는 자리 — 원한 0.9 · 할 일 6 몸-날 · 값이 가까운 몸 여섯 · 더미 반 치 · 위험은 힘이 차례를 바꿀 만큼(0.02))
  const B1 = [{ e: 0.5, s: 1 }, { e: 0.55, s: 0.7 }, { e: 0.62, s: 1.3 }, { e: 0.7, s: 0.9 }, { e: 0.8, s: 2 }, { e: 0.9, s: 1.1 }];
  const R1 = { gL: 0.9, W: 6, N: 12 };
  { let a2 = 0, b2 = 4; for (let i = 0; i < 200; i++) { const m = (a2 + b2) / 2, q = X(Object.assign({}, R1, { kap: m }), B1); if (q.x < q.T / 2) a2 = m; else b2 = m; } R1.kap = (a2 + b2) / 2; }
  const withE1 = (k, v) => { const B = B1.map((q) => Object.assign({}, q)); B[k].e = v; return B; };
  const withS1 = (k, v) => { const B = B1.map((q) => Object.assign({}, q)); B[k].s = v; return B; };
  const X1 = (o, B) => X(Object.assign({}, R1, o || {}), B || B1);
  out.d = {}; out.dBase = { kap: R1.kap, n: X1().n, x: X1().x, T: X1().T };
  for (const [name, f, lo, hi] of [
    ['kap', (v) => X1({ kap: v }), 0, 3], ['e1', (v) => X1({}, withE1(1, v)), 0, 2], ['e4', (v) => X1({}, withE1(4, v)), 0, 2],
    ['s2', (v) => X1({ pi: 0.02 }, withS1(2, v)), 0.2, 3], ['pi', (v) => X1({ pi: v }), 0, 0.05], ['gH', (v) => X1({ gH: v }), 0, 0.6], ['W', (v) => X1({ W: v }), 0.05, 12]]) {
    out.d[name + ':x'] = zoom((v) => f(v).x, lo, hi); out.d[name + ':n'] = zoom((v) => f(v).n, lo, hi);
  }
  //   ①e 몸이 다 같으면 종전 셈(같은 자리 · 몸 여섯 값 1 · 힘 1 · κ 1)
  const Bh = Array.from({ length: 6 }, () => ({ e: 1, s: 1 })), Rh = Object.assign({}, R1, { kap: 1 });
  { let a3 = G.TH, b3 = 1; for (let i = 0; i < 200; i++) { const m = (a3 + b3) / 2, q = X(Object.assign({}, Rh, { gL: m }), Bh); if (q.x < q.T / 2) a3 = m; else b3 = m; } Rh.gL = (a3 + b3) / 2; }   // x 가 한 번 치 속인 높이
  const Fq = G.flowOf(Rh.gL, base.gH, base.vd, base.dk);
  const h = X(Rh, Bh), hOld = G.t1520X(Object.assign({}, base, Rh, { nMax: 6, bodies: undefined, kap: undefined }));
  out.e = { gL: Rh.gL, n: h.n, nWant: Math.min(6, Math.max(1, Math.sqrt(Fq * Rh.W / (2 * base.w * (1 + base.r))))), x: h.x, xOld: hOld.x, T: h.T, Told: hOld.T, MB: h.MB, MBold: hOld.MB };
  process.stdout.write('@@' + JSON.stringify(out) + '\n'); process.exit(0);
}

// ── ㉯ 마을 아이 ─────────────────────────────────────────────────────────────
function vilChild(bait, mode) {
  process.env.T1447_PERSON_GRUDGE = '1'; process.env.T1447_VALUE = 'shadow';
  if (mode === 'voff') process.env.T1520_PUNISH_FLOW = '0'; else process.env.T1520_PUNISH_FLOW = '1';   // ★[T1974] 켬 기본 뒤 끔 팔 = `=0`
  Object.assign(process.env, { ENABLE_VILLAGES: '1' });
  baitHook(bait);
  const un = quiet();
  process.on('uncaughtException', fail);
  const SV = require(VFILE), G = require(GFILE);
  un();
  const out = { on: SV.T1447_GRUDGE, flow: !!SV.T1520_FLOW };
  const ta = { isBlocked: () => false, fert: () => 0.5, isWater: () => false };
  //   사람(econ) — 직업 · 솜씨(전쟁 층 칸을 미리 채워 둔다: 전사 칼 6 · 사냥꾼 활 4 · 그 밖 2)
  const person = (id, job) => ({ id, currentJob: job, skills: job === 'hunter' ? { archery: 4, hunting: 2 } : {}, traits: {}, _wsInit: 1, _wsSword: job === 'warrior' ? 6 : 2, _wsSpear: 2, _wsSling: 2 });
  const mkVil = (dbId, ccx, ccy, jobs, food, pop) => {
    const T = new Set(); for (let dy = -8; dy <= 8; dy++) for (let dx = -8; dx <= 8; dx++) if (dx * dx + dy * dy <= 64) T.add((ccx + dx) + ',' + (ccy + dy));
    const npcs = Array.from({ length: pop }, (_, i) => person(i, jobs[i % jobs.length]));
    const counts = {}; for (const q of npcs) counts[q.currentJob] = (counts[q.currentJob] || 0) + 1;
    return { dbId, name: '시험' + dbId, ccx, ccy, _terrSet: T, npcPids: [], _houseCells: [], housesPx: [], _granList: [],
      econ: { name: '시험' + dbId, land: { size: 1000, fertility: 0.6, water: 0.5, game: 0.4, wood: 0.5, ore: 0.2, stone: 0.3, arable: 0.6 }, housing: pop, npcs, storage: { food, wood: 50 }, counts, founder: null } };
  };
  const players = new Map(), npcs = new Set(), calls = { raze: [], unclaim: [] };
  const claimRows = [];
  const ci = () => G.ciBuild(claimRows, 'k' + claimRows.length + '|' + claimRows.map((r) => r.cells.length + ':' + r.vid).join(','));
  let present = false;
  const deps = { players, npcs, moveSpeed: 64, dayPhaseRatio: 0.7, broadcast: () => {},
    t1447ClaimIdx: () => ci(), t1447Offer: () => 'queued', t1447ChiefSay: () => {}, t1447Survey: () => ({ bld: 0, hits: 0 }),
    t1447Raze: (pid, cells) => { calls.raze.push([pid, cells.length]); return { razed: 0, hits: 0, drops: 0 }; },
    t1447Unclaim: (pid, keys) => { calls.unclaim.push([pid, keys.slice()]); for (const r of claimRows) if (r.pid === pid) r.cells = r.cells.filter(([x, y]) => !keys.includes(x + ',' + y)); return { n: keys.length, split: false }; },
    t1447Loot: () => ({ items: {}, value: 0, kg: 0 }), t1447Depart: () => {}, t1447Done: () => {}, t1447Day: () => {}, t1447OnClaim: () => true,
    t1520Bld: () => new Map(), t1520HitMin: 0.5, t1520Present: () => present, t1520PieceAlive: () => true, t1520BlockG: (o, n, vid, onC, ell) => ell };
  const world = { day: 100 }, bodyExits = new Map();
  const sq = (x0, y0, s) => { const c = []; for (let y = y0; y < y0 + s; y++) for (let x = x0; x < x0 + s; x++) c.push([x, y]); return c; };
  const JA = ['farmer', 'fisher', 'forager', 'lumberjack'], JB = ['warrior', 'hunter', 'farmer', 'fisher', 'lumberjack'];
  const VA = mkVil(1, 200, 200, JA, 3000, 40), VB = mkVil(2, 400, 200, JB, 3000, 40), VC = mkVil(3, 600, 200, JA, 3000, 40), VD = mkVil(4, 800, 200, JA, 3000, 40), VE = mkVil(5, 1000, 200, JA, 3000, 40);
  const VS = [VA, VB, VC, VD, VE];
  for (const [V, jobs] of [[VA, JA], [VB, JB], [VC, JA], [VD, JA], [VE, JA]]) jobs.forEach((j, i) => { const pid = 'n' + V.dbId + '_' + i; players.set(pid, { pid, x: V.ccx * 32 + 16, y: V.ccy * 32 + 16, hp: 100, simJob: j }); npcs.add(pid); V.npcPids.push(pid); });
  SV.__t1447.setup({ deps, villages: VS, byDbId: new Map(VS.map((V) => [V.dbId, V])), byEcon: new Map(VS.map((V) => [V.econ, V])), econV2: fakeE2, ta, world, zoneId: 'test', warCore: W, bodyExits, dayMs: 1000 });
  const advance = () => { const d = world.day; for (const r of bodyExits.values()) if (r.ppd != null) r.L = Math.min(r.len, Math.max(0, (d - r.d0) * r.ppd)); };
  const DAY = (n, pre) => { for (let i = 0; i < n; i++) { world.day++; advance(); if (pre) pre(); SV.__t1447.day(world.day * 1000); } };
  const claim = (V, pid, x0, y0, v, s) => { claimRows.push({ cid: 'c' + pid, pid, name: pid, kind: 'personal', state: 'active', cells: sq(x0, y0, s || 3), vid: null }); ci();
    V.econ._grudgeLand = V.econ._grudgeLand || {}; V.econ._grudgeLand[pid] = { c: sq(x0, y0, s || 3).map(([x, y]) => x + ',' + y), d0: 1, v }; };
  if (mode === 'voff') {   // ㉲ 끔 — 종전 뽑기(전사 · 사냥꾼만)
    claim(VA, 'oA', 209, 199, 0.6);
    const P = SV.t1447Plan(VA, 'oA');
    out.off = { fighters: P.fighters, bodies: (P.bodies || []).map((p) => p.simJob), t1520: !!P.t1520, S: SV.__t1520 ? SV.__t1520.S.decide + SV.__t1520.S.rot : 0, party: P.party || null };
    process.stdout.write('@@' + JSON.stringify(out) + '\n'); process.exit(0);
  }
  const S = SV.__t1520.S;
  const plan = (V, pid) => { const P = SV.__t1520.plan(V, pid); return P.t1520 ? P : null; };
  //   ②a 누구나 — 전사 · 사냥꾼 없는 마을(농부 · 어부 · 채집꾼 · 나무꾼)
  claim(VA, 'pA', 209, 199, 0.62);
  const PA = plan(VA, 'pA');
  out.a = { order: PA ? PA.t1520.order : null, party: PA ? PA.party : null, pool: PA ? PA.t1520.pool : null, poolE: PA ? PA.t1520.poolE : null, e: PA ? Object.fromEntries(JA.map((j) => [j, SV.__t1520.bodyOf(VA, players.get('n1_' + JA.indexOf(j))).e])) : null };
  let jA = null; for (let i = 0; i < 12 && !jA; i++) { DAY(1, () => { if (VA.econ._grudgeLand.pA) VA.econ._grudgeLand.pA.v = 0.62 / G.DK; }); jA = SV.__t1447.jobs.find((j) => j.pid === 'pA' && j.vid === 1) || null; }
  out.a.dep = jA ? { d: jA.d0, jobs: (jA.t1520 && jA.t1520.party || []).map((b) => b.job), vil: jA.t1520 && jA.t1520.vil, n: jA.pids.length } : null;
  //   ②b 가장 싼 몸부터 · 통나무 값 네 배 → 나무꾼 뒤로 · 주인이 곁(위험)이면 싸움 힘 차례
  claim(VB, 'pB', 409, 199, 0.62);
  const ob = plan(VB, 'pB');
  WOODX = 4; const ob4 = plan(VB, 'pB'); WOODX = 1;
  present = true; const obP = plan(VB, 'pB'); present = false;
  const eB = Object.fromEntries(JB.map((j) => [j, SV.__t1520.bodyOf(VB, players.get('n2_' + JB.indexOf(j)))]));
  out.b = { order: ob && ob.t1520.order, party: ob && ob.party.map((q) => q.job), order4: ob4 && ob4.t1520.order, orderP: obP && obP.t1520.order, e: Object.fromEntries(Object.entries(eB).map(([k, q]) => [k, [+q.e.toFixed(4), +q.s.toFixed(4)]])), xP: obP && obP.t1520.x };
  //   ②d 값 단위 — 시세 다섯 배 · 싸움 솜씨 열 배
  const pick = (P) => ({ order: P.t1520.order.join(','), x: P.t1520.x, n: P.t1520.n, T: P.t1520.T, MB: P.t1520.MB });
  PS = 1; const u1 = pick(plan(VB, 'pB')); PS = 5; const u5 = pick(plan(VB, 'pB')); PS = 1;
  for (const q of VB.econ.npcs) { q._wsSword *= 10; q._wsSpear *= 10; q._wsSling *= 10; q.skills = Object.assign({}, q.skills, q.skills.archery ? { archery: q.skills.archery * 10 } : {}); }
  present = true; const w10 = plan(VB, 'pB').t1520.order.join(','); present = false;
  for (const q of VB.econ.npcs) { q._wsSword /= 10; q._wsSpear /= 10; q._wsSling /= 10; if (q.skills.archery) q.skills.archery /= 10; }
  present = true; const w1 = plan(VB, 'pB').t1520.order.join(','); present = false;
  out.d = { u1, u5, w1, w10 };
  const R = 40 * 30;   // 꾸민 예비(사람 마흔 × 30날) — 곳간 줄의 높이만 고른다(값은 econ 시세 줄이 낸다)
  //   ②c 굶는 마을 — 곳간을 바꿔 가며 같은 날 같은 원한의 x · 곳간 0 이면 스무 날 안 나선다
  claim(VC, 'pC', 609, 199, 0.62);
  //   높이 — 곳간이 예비만큼일 때 x 가 한 번 치의 가운데(속)인 땅 원한(부호가 보이게 · 이분 찾기)
  { const LC = VC.econ._grudgeLand.pC; VC.econ.storage.food = R; let lo = G.TH, hi = 1; for (let i = 0; i < 80; i++) { const m = (lo + hi) / 2; LC.v = m; const X = plan(VC, 'pC').t1520; if (X.x < X.T / 2) lo = m; else hi = m; } LC.v = (lo + hi) / 2; }
  const xs = [];
  for (const f of [2 * R, R, R / 2, R / 10, 0]) { VC.econ.storage.food = f; const P = plan(VC, 'pC'); xs.push([f, P ? +P.t1520.x.toFixed(8) : null, P ? +P.t1520.kap.toFixed(4) : null, P ? +P.t1520.n.toFixed(4) : null, P ? +P.t1520.T.toFixed(6) : null]); }
  VC.econ.storage.food = 0;
  let jC = null; for (let i = 0; i < 20 && !jC; i++) { DAY(1, () => { VC.econ.storage.food = 0; if (VC.econ._grudgeLand.pC) VC.econ._grudgeLand.pC.v = 0.62 / G.DK; }); jC = SV.__t1447.jobs.find((j) => j.pid === 'pC' && j.vid === 3) || null; }
  out.c = { xs, dep0: !!jC, fund0: !!(VC.econ._t1520Fund && VC.econ._t1520Fund.pC) };
  //   ②e 더미 썩음 — 곳간 30날치 · 120날치
  const E2 = require(path.join(ROOT, 'sim', 'economy-sim-v2'));
  const rotAt = (days) => {
    VD.econ.storage.food = days * VD.econ.npcs.length;
    delete VD.econ._t1520Fund; SV.__t1520.fund(VD, 'pD', 2); const F = VD.econ._t1520Fund.pD, f0 = F.food, b0 = F.bd;
    const tot = (VD.econ.storage.food + f0) / VD.econ.npcs.length, q = E2._t1152Probe.rho(tot);
    const r0 = S.rot; SV.__t1520.fundRot(); const F1 = VD.econ._t1520Fund && VD.econ._t1520Fund.pD;
    return { days, f0, f1: F1 ? F1.food : null, b0, b1: F1 ? F1.bd : null, q, rot: S.rot - r0 };
  };
  out.e = { r30: rotAt(30), r120: rotAt(120) };
  //   ②f 다시 짓는 품의 표
  const types = ['hut', 'granary', 'well', 'furnace', 'charcoal_kiln', 'bridge', 'wall', 'floor', 'door', 'fence', 'stair', 'chest', 'campfire', 'farmland', 'workbench', 'drying_rack', 'salt_kiln'];
  out.f = { B: Object.fromEntries(types.map((t) => [t, SV.t1520Rebuild(t)])), bloomery: SV.t1520Rebuild('furnace', 'bloomery'),
    want: { hut: require(path.join(ROOT, 'server', 'hut-stages')).HUT_STAGES.length, granary: require(path.join(ROOT, 'server', 'granary-stages')).GRANARY_STAGES.length, well: require(path.join(ROOT, 'server', 'well-stages')).WELL_STAGES.length,
      furnace: require(path.join(ROOT, 'server', 'smelt-uses')).FURNACE_KINDS.crucible.stages.length, bloomery: require(path.join(ROOT, 'server', 'smelt-uses')).FURNACE_KINDS.bloomery.stages.length,
      charcoal_kiln: require(path.join(ROOT, 'server', 'smelt-uses')).CHARCOAL_KILN_STAGES.length, bridge: require(path.join(ROOT, 'server', 'bridge-stages')).bridgeStages(0, 0).length } };
  //   ②g 보낼 몸 = 더미가 덮는 데까지 — 6×6 사유지 · n* 가 1 과 2 사이 끝수 ¾ 인 땅 원한(이분 찾기 · 날마다 같은 높이) · 떠나서 닿아 집에 올 때까지
  claim(VE, 'pE', 1009, 197, 0.62, 6);
  const LE = VE.econ._grudgeLand.pE;
  { let lo = G.TH, hi = 1; for (let i = 0; i < 80; i++) { const m = (lo + hi) / 2; LE.v = m; const X = plan(VE, 'pE').t1520; if (X.n < 1.75) lo = m; else hi = m; } LE.v = (lo + hi) / 2; }
  const vE = LE.v, nE = plan(VE, 'pE').t1520.n;
  let depE = null, arrE = null, homeE = null;
  for (let i = 0; i < 40 && !homeE; i++) {
    DAY(1, depE ? null : () => { if (VE.econ._grudgeLand.pE) VE.econ._grudgeLand.pE.v = vE / G.DK; });
    const jE = SV.__t1447.jobs.find((j) => j.pid === 'pE' && j.vid === 5); if (!jE) continue;
    if (!depE) depE = { n: jE.pids.length, nCalc: jE.t1520.nCalc, food: jE.t1520.food, T: jE.t1520.T, w: jE.t1520.w };
    if (jE.arriveDay != null && !arrE) arrE = { freed: jE.t1520.freed, left: jE.t1520.left, work: jE.t1520.work, W: jE.t1520.W };
    if (jE.st === 'done') homeE = { eaten: jE.t1520.eaten, back: jE.t1520.back };
  }
  out.g = { v: vE, n0: nE, cells: 36, dep: depE, arr: arrE, home: homeE };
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
  cA: (c) => c.a.up.every(([i, r0, r1]) => r1 >= r0) && c.a.up.some(([i, r0, r1]) => r1 > r0) && c.a.tie.join(',') === '0,1,2' && [1, 5].includes(c.a.first),
  cB: (c) => c.b.pOrd[0] === 1 && c.b.pOrd[c.b.pOrd.length - 1] === 0 && c.b.zOrd.join(',') === '0,1,2,3' && c.b.pOrd2[0] === 0 && c.b.zero.join(',') === '1,0',
  cC: (c) => c.c.ks.every((r, i, A) => i === 0 || (r[1] <= A[i - 1][1] + 1e-12 && r[2] <= A[i - 1][2] + 1e-12)) && c.c.ks[0][2] > c.c.ks[c.c.ks.length - 1][2] && c.c.ks[0][1] > c.c.ks[3][1] && c.c.x0 < 0,
  cD: (c) => Object.values(c.d).every(([j0, jz]) => jz <= j0 / 10 + 1e-12) && Object.keys(c.d).filter((k) => c.d[k][0] > 0).length >= 10 && c.dBase.n > 1 && c.dBase.x > 0 && c.dBase.x < c.dBase.T,
  cE: (c) => Math.abs(c.e.n - c.e.nWant) < 1e-9 && c.e.n > 1 && c.e.n < 6 && c.e.x > 0 && c.e.x < c.e.T && Math.abs(c.e.x - c.e.xOld) < 1e-9 && Math.abs(c.e.T - c.e.Told) < 1e-12 && Math.abs(c.e.MB - c.e.MBold) < 1e-9,
  vA: (v) => !!(v.a.order && v.a.party && v.a.party[0] && v.a.party[0].job === 'lumberjack' && v.a.pool === 4 && v.a.dep && v.a.dep.jobs[0] === 'lumberjack' && v.a.dep.vil && v.a.dep.vil.pool === 4 && v.a.dep.vil.poolE > 0 && v.a.dep.vil.N === 40),
  vB: (v) => { const b = v.b;
    const es = b.order.map((j) => b.e[j][0]); const sorted = es.every((x, i) => i === 0 || x >= es[i - 1] - 1e-12);
    return sorted && b.party[0] === 'lumberjack' && b.order4.indexOf('lumberjack') > b.order.indexOf('lumberjack') && b.orderP[0] === 'warrior' && b.xP <= 0; },
  vC: (v) => v.c.xs.slice(0, 4).every((r, i, A) => i === 0 || r[1] <= A[i - 1][1] + 1e-12) && v.c.xs[0][1] > v.c.xs[3][1] && v.c.xs.every((r) => r[2] != null) && v.c.xs[0][2] > v.c.xs[3][2] && !v.c.dep0 && !v.c.fund0,
  vD: (v) => v.d.u1.order === v.d.u5.order && ['x', 'n', 'T', 'MB'].every((k) => Math.abs(v.d.u1[k] - v.d.u5[k]) <= 1e-9 * Math.max(1, Math.abs(v.d.u1[k]))) && v.d.u1.x > 0 && v.d.w1 === v.d.w10,
  vE: (v) => { const a = v.e.r30, b = v.e.r120; return a.f1 != null && Math.abs(a.f1 - a.f0 * (1 - a.q)) < 1e-12 && Math.abs(a.b1 - a.b0 * (1 - a.q)) < 1e-12 && a.q > 0 && Math.abs(a.rot - a.f0 * a.q) < 1e-12 && b.q > a.q && Math.abs(b.f1 - b.f0 * (1 - b.q)) < 1e-12; },
  vF: (v) => { const f = v.f; return f.B.hut === f.want.hut && f.B.granary === f.want.granary && f.B.well === f.want.well && f.want.well > 0 && f.B.furnace === f.want.furnace && f.bloomery === f.want.bloomery && f.B.charcoal_kiln === f.want.charcoal_kiln && f.B.bridge === f.want.bridge &&
    ['wall', 'floor', 'door', 'fence', 'stair', 'chest', 'campfire', 'farmland', 'workbench', 'drying_rack', 'salt_kiln'].every((t) => f.B[t] === 0); },
  vG: (v) => { const g = v.g; return !!(g.dep && g.arr && g.home && g.dep.nCalc - Math.floor(g.dep.nCalc) >= 0.5 && g.dep.n === Math.floor(g.dep.nCalc) && g.arr.freed === g.cells && g.arr.left === 0 && Math.abs(g.arr.work - g.arr.W) < 1e-9 &&
    g.home.back > 0 && Math.abs(g.home.eaten + g.home.back - g.dep.food) < 1e-9); },
  off: (o) => o.off && o.off.fighters === 0 && o.off.bodies.length === 0 && !o.off.t1520 && o.off.S === 0 && o.off.party === null,
};
function main() {
  let pass = 0, fail = 0;
  const ok = (c, name, detail) => { if (c) { pass++; console.log(`  ✓ ${name}${detail ? ' — ' + detail : ''}`); } else { fail++; console.log(`  ✗ ${name}${detail ? ' — ' + detail : ''}`); } };
  const safe = (f, x) => { try { return !!f(x); } catch (e) { return false; } };
  console.log('[㉮ 셈 — grudge.js · 켬]');
  const c = run('calc');
  if (c.err || !c.flow || !c.a) { for (const n of ['①a', '①b', '①c', '①d', '①e']) ok(false, `${n} 셈`, c.err || '손잡이가 안 선다(옛 코드)'); }
  else {
    ok(safe(J.cA, c), '①a 일손 값 ↑ → 그 몸이 뒤로(앞으로 가는 일 0) · 값이 같으면 명부 차례 · 가장 싼 몸이 맨 앞', JSON.stringify(c.a));
    ok(safe(J.cB, c), '①b 싸움 힘 ↑ → 앞으로(위험 있을 때 — 힘 1.5 가 맨 앞 · 0.5 가 맨 뒤 · 0.5 를 3 으로 올리면 맨 앞) · 위험 0 이면 차례 그대로 · 힘 0 은 위험이 있으면 맨 뒤', JSON.stringify(c.b));
    ok(safe(J.cC, c), '①c 먹을 것 ↓(κ ↓) → 나서는 몸 n* ↓ · 떼어 둘 x ↓(줄지 않는 일 0) · κ 0 이면 더미를 되돌린다', JSON.stringify(c.c.ks.map((r) => r.map((x) => +(+x).toFixed(5)))));
    ok(safe(J.cD, c), '①d 튀는 자리 0 — κ · 몸값 둘 · 힘(위험 있을 때) · 위험 · 해코지 원한 · 할 일마다 x · n* 의 가장 큰 걸음 칸을 네 번 확대하면 1/10 밑으로', JSON.stringify(c.d));
    ok(safe(J.cE, c), '①e 몸이 다 같고(값 1 · 힘 1) 위험 0 이면 종전 셈 — n* = √(F·W ÷ 2w(1 + r)) · x 같음', JSON.stringify(c.e));
  }
  console.log('\n[㉯ 마을 — 누구나 · 가장 싼 몸부터 · 굶는 마을 · 값 단위 · 더미 썩음 · 품 표]');
  const v = run('vil');
  if (v.err || !v.flow || !v.a) ok(false, '②a ~ ②g 마을 아이', v.err || '손잡이가 안 선다(옛 코드)');
  else {
    ok(safe(J.vA, v), '②a 누구나 — 전사 · 사냥꾼 없는 마을(농부 · 어부 · 채집꾼 · 나무꾼)도 나선다 · 가장 싼 나무꾼이 걸어간다 · 간 몸 직업 · 그 마을 그날 일손(몸 넷 · 버는 값 합 · 사람 마흔)이 일감에 적힌다', JSON.stringify(v.a));
    ok(safe(J.vB, v), '②b 가장 싼 몸부터 — 차례 = 하루 버는 값 차례 · 통나무 값 네 배면 나무꾼이 뒤로 · 주인이 곁(위험)이면 싸움 힘 차례(전사 먼저 — 값이 낸 차례 · 그날 x ≤ 0)', JSON.stringify(v.b));
    ok(safe(J.vC, v), '②c 굶는 마을 — 곳간이 예비의 두 배 · 한 배 · 반 · 1/10 로 줄수록 x 가 준다(κ 도) · 곳간 0 이면 스무 날 동안 더미가 안 차 안 나선다', JSON.stringify(v.c));
    ok(safe(J.vD, v), '②d 값 단위 — 시세 다섯 배여도 차례 · x · n* · 한 번 치 · 한계편익이 같다 · 싸움 솜씨 열 배여도 차례가 같다', JSON.stringify(v.d));
    ok(safe(J.vE, v), '②e 더미 썩음 — 하루 = econ 부패 정본이 그 날치 곳간 식량에 거는 몫(30날치 0.001) · 몸-날 장부도 같은 몫 · 120날치(넘치는 곳간)는 더 빨리', JSON.stringify(v.e));
    ok(safe(J.vF, v), '②f 다시 짓는 품의 표 — 움집 · 곳간 · 우물 · 노 둘 · 숯가마 · 다리 = 공정 단계 수 ÷ 하루 한 단계 · 벽 · 바닥 · 문 · 울 · 계단 · 상자 · 모닥불 · 밭 · 작업대 · 건조대 · 소금가마 = 0(품 없음)', JSON.stringify(v.f.B));
    ok(safe(J.vG, v), '②g 보낼 몸 = 더미가 덮는 데까지 ⌊n*⌋(n* 끝수 ¾ 여도 올리지 않는다) · 6×6 서른여섯 칸을 다 풀고(남은 칸 0 · 한 일 = 할 일) · 덜 걸은 몫은 곳간으로', JSON.stringify(v.g));
  }
  console.log('\n[㉲ 끔]');
  const vo = run('vil', '-', 'voff');
  ok(!vo.err && !vo.flow && safe(J.off, vo), '⑤ 손잡이 끔 — 종전 뽑기(전사 · 사냥꾼만 — 그 마을은 0) · T1520 셈 0', vo.err || JSON.stringify(vo.off));

  console.log('\n[미끼 여덟 — 사본마다 자리 꼭 한 번 · 빨강 줄]');
  const B = (name, kind, mode, red) => {
    const r = run(kind, name, mode);
    const n = (() => { const b = BAITS[name]; let src = ''; try { src = require('fs').readFileSync(b.file, 'utf8'); } catch (e) { return 0; } return LB.count(src, b.at[0]); })();
    let isRed = false, why = '';
    try { isRed = !r.err && !r.baitErr && red(r); why = r.err || r.baitErr || ''; } catch (e) { why = e.message; }
    return { n, red: n === 1 && isRed, why: why ? ' · ' + String(why).slice(0, 200) : '' };
  };
  let b;
  b = B('warhunt', 'vil', '-', (r) => !J.vA(r)); ok(b.red, '미끼 전사 · 사냥꾼만 고르는 사본 → ②a 빨강(전사 · 사냥꾼 없는 마을은 영영 안 나선다)', `바꾼 자리 ${b.n}${b.why}`);
  b = B('jobrank', 'vil', '-', (r) => !J.vB(r)); ok(b.red, '미끼 직업 순서를 박은(전사 → 사냥꾼 → 그 밖) 사본 → ②b 빨강', `바꾼 자리 ${b.n}${b.why}`);
  b = B('starve', 'vil', '-', (r) => !J.vC(r)); ok(b.red, '미끼 굶는 마을도 나서는(오늘 먹을 것이 귀해도 앞날을 그대로 세는) 사본 → ②c 빨강', `바꾼 자리 ${b.n}${b.why}`);
  b = B('norot', 'vil', '-', (r) => !J.vE(r)); ok(b.red, '미끼 더미가 안 썩는 사본 → ②e 빨강', `바꾼 자리 ${b.n}${b.why}`);
  b = B('offdiff', 'vil', 'voff', (r) => !J.off(r)); ok(b.red, '미끼 끔에서 한 칸 다른(끔에서도 누구나 뽑는) 사본 → ⑤ 빨강', `바꾼 자리 ${b.n}${b.why}`);
  b = B('nopower', 'calc', '-', (r) => !J.cB(r)); ok(b.red, '미끼 싸움 힘을 안 읽는 사본 → ①b 빨강', `바꾼 자리 ${b.n}${b.why}`);
  b = B('notable', 'vil', '-', (r) => !J.vF(r)); ok(b.red, '미끼 우물의 공정 표가 빠진 사본 → ②f 빨강', `바꾼 자리 ${b.n}${b.why}`);
  b = B('roundup', 'vil', '-', (r) => !J.vG(r)); ok(b.red, '미끼 몸 수를 반올림하는(더미보다 많이 보내는) 사본 → ②g 빨강(마지막 칸이 남는다)', `바꾼 자리 ${b.n}${b.why}`);
  console.log(`\n결과: ${pass} 통과 · ${fail} 실패`);
  process.exit(fail ? 1 : 0);
}

if (process.argv[2] === '--calc') calcChild(process.argv[3]);
else if (process.argv[2] === '--vil') vilChild(process.argv[3], process.argv[4]);
else main();

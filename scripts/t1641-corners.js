// (@regress 없음 — 코너 점검 스크립트 · 제품 무접촉 · T1641 할 일 6) 실행: node scripts/t1641-corners.js
// 코너 넷: ① 받을 곳이 다 굶는 해 ② 겨울 길 ③ 떠난 사람이 지고 가는 짐 25 kg 이 남는 사람 몫을 줄이는가 ④ 껐다 켜기 사이에 쌓인 소수 몫이 남는가
'use strict';
const path = require('path'), { spawnSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..');
if (process.argv[2] === '--acc') {   // 아이 — 소수 몫 칸 `_t1641Acc` (손잡이 끔/켬 한 판)
  const E = require(path.join(ROOT, 'sim', 'economy-sim.js'));
  E.setSeed(5);
  const acc0 = Number(process.argv[3] || 0);
  const v = E.createVillage({ name: '시험', initialPop: 40, fertility: 0.8, water: 0.3, game: 0.3, wood: 1, ore: 0, stone: 1, size: 400 });
  v.storage.food = 40 * 30; v._t1641Acc = acc0;
  const mk = (i, N) => ({ name: 'r' + i, _distIdx: i, npcs: new Array(N).fill(0).map(() => ({})), _t1641Ring: Array.from({ length: 12 }, (_, k) => ({ d: k + 1, N, F: 2000, P: N * 1.2, Imp: 0, cntF: N / 2, capF: N / 2 + 3, beds: N + 8 })) });
  const R = mk(1, 30);
  const W = { villages: [v, R], _distMatrix: [[0, 2000], [2000, 0]], t1075Emigrate: () => false };   // 호스트가 못 받는다 — 쌓기만 본다
  v._distIdx = 0; v._world = W; R._world = W;
  let day0 = 30;
  for (let d = 0; d < 10; d++) E.tickVillage(v, day0 + d);
  const out = { on: !!E.T1641_LEAVE_MBMC, acc: v._t1641Acc == null ? null : +v._t1641Acc.toFixed(9) };
  if (E.T1641_LEAVE_MBMC) { const a = v._t1641Acc || 0; const r = E.t1641Leave(v, day0 + 10); out.afterLeave = +(v._t1641Acc || 0).toFixed(9); out.gain = +((v._t1641Acc || 0) - a).toFixed(9); }
  process.stdout.write('\n' + JSON.stringify(out));
  process.exit(0);
}
if (process.argv[2] === '--pack') {   // 아이 — 정본 `_t1080Pack` 호스트(서버 villages.js)에서 짐을 싸 본다
  process.env.ENABLE_VILLAGES = '0'; process.env.T577_CAND_WALK = '1'; process.env.T627_TRIP_DAY = '0';
  const R = (p) => require(path.join(ROOT, p));
  const econ = R('sim/economy-sim'), WarCore = R('sim/war-core'), V = R('server/villages');
  const mk = (id, n) => { const e = econ.createVillage({ fertility: 1, water: 1, stone: 1, ore: 1, wood: 1, game: 1, size: 60, arable: 1, initialPop: n, name: 'v' + id });
    return { dbId: id, name: 'v' + id, ccx: 200 * id, ccy: 200, econ: e, npcPids: [], housesPx: [], _maxRPx: 100 }; };
  const vils = [mk(1, 20), mk(2, 20)];
  const W = { day: 400, seed: 7, villages: vils.map((v) => v.econ) };
  const war = WarCore.createWar({ food: econ, world: W, villages: vils });
  const H = V.__p3Bind({ ready: true, zoneId: 'test', deps: { players: new Map(), npcs: new Set(), broadcast: () => {}, spawnNpc: () => null, isTerrainBlockedLocal: () => false, moveSpeed: 64, corpseMs: 1, deathDrop: () => 0, setHp: (p, v) => v },
    villages: vils, byDbId: new Map(vils.map((v) => [v.dbId, v])), byEcon: new Map(vils.map((v) => [v.econ, v])), world: W, routeCache: new Map(), _route: null, _distCtx: null, roads: null, war, econ, epoch: 0, dayMs: 30000, lastGameDay: 400, bodyExits: new Map(), _bxTickAt: 0 });
  const fe = (e) => H.state.war.bagFE(e.storage, {});
  const run = (perFn) => { const v = vils[0], e = v.econ; for (const k of Object.keys(e.storage)) e.storage[k] = 0; e.storage.food = 12; e.storage.fish = 8; const N = e.npcs.length, f0 = fe(e); const pk = H._t1080Pack(v, 1, perFn(N)); const f1 = fe(e); return { 곳간0: +f0.toFixed(3), 지고감: +pk.fe.toFixed(3), 남는곳간: +f1.toFixed(3), kg: +pk.kg.toFixed(2), ratio: +((f1 / (N - 1)) / (f0 / N)).toFixed(6) }; };
  const on = run((N) => N), old = run(() => undefined);
  process.stdout.write('\n' + JSON.stringify({ on, old }));
  process.exit(0);
}
const E = (() => { delete process.env.T1641_LEAVE_MBMC; return require(path.join(ROOT, 'sim', 'economy-sim.js')); })();
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  OK  ' : '  NO  ') + m + (x !== undefined ? '  ' + JSON.stringify(x) : '')); return !!c; };
const qOf = (h, rs, o) => {
  o = Object.assign({ H: 30, d: 0, D: 14, u: 1, packCap: 25 / 0.7 }, o || {});
  const M = E.t1641Model(Object.assign({ H: o.H }, h), o.u);
  const cands = rs.filter((r) => isFinite(r.t)).map((r, i) => ({ key: i, t: r.t, M: E.t1641Model(Object.assign({ H: o.H }, r), o.u) }));
  return E.t1641Q(M, cands, { d: o.d, D: o.D, pack: Math.min(M.F / M.N, o.packCap) }).q;
};
const dec = (a) => a.every((x, i) => i === 0 || x <= a[i - 1] + 1e-9);

// ① 받을 곳이 다 굶는 해 — 집도 굶는다(곳간 0 · 흐름이 모자란다). 받는 곳 흐름을 건강 → 굶음으로 천천히 내린다
{
  const home = { N: 40, F: 0, P: 12, Imp: 0, cntF: 20, capF: 21, beds: 44 };   // 집 몫 0.3
  const rcv = (P, F) => [{ N: 30, F, P, Imp: 0, cntF: 15, capF: 16, beds: 34, t: 3 }, { N: 50, F, P: P * 50 / 30, Imp: 0, cntF: 25, capF: 26, beds: 54, t: 5 }];
  const grid = [30, 24, 18, 12, 9, 6, 3, 0].map((P) => qOf(home, rcv(P, P === 30 ? 900 : 0)));
  ok(grid.every((x) => isFinite(x) && x >= 0), '① q 는 늘 유한 · 0 이상', grid.map((x) => +x.toFixed(2)));
  ok(dec(grid), '① 받는 곳이 굶을수록 떠남은 줄기만 한다(튀지 않는다)');
  ok(grid[grid.length - 1] < 1e-6 && grid[grid.length - 2] < 1e-6, '① 받을 곳이 집만큼 · 집보다 더 굶으면 떠남 0 (굶는 곳으로 몰려 가지 않는다)', grid.slice(-3));
  // 잔 눈금(받는 곳 흐름 12.0 → 13.0 · 0.1 씩): 입력을 조금 바꾸면 출력도 조금인가
  const fine = []; for (let P = 12; P <= 13.001; P += 0.1) fine.push(qOf(home, [{ N: 30, F: 0, P, Imp: 0, cntF: 15, capF: 16, beds: 34, t: 3 }]));
  let big = 0; for (let i = 1; i < fine.length; i++) big = Math.max(big, Math.abs(fine[i] - fine[i - 1]));
  ok(big <= 3, '① 잔 눈금에서 한 눈금(받는 곳 흐름 0.1) 사이 q 가 튀지 않는다(최대 ' + big.toFixed(1) + ' 명)', fine.map((x) => +x.toFixed(1)));
  const tiny = qOf(home, rcv(12, 0)), eq = qOf(home, rcv(12 * 30 / 40, 0));
  ok(tiny >= 0 && eq <= 1e-6, '① 받는 곳 몫 = 집 몫이면 길 값만큼 떠남 0', { eq: +eq.toFixed(4) });
}
// ② 겨울 길 — 지평 H 가 겨울 남은 날로 짧다. 길 t 가 H 에 닿거나 넘는다
{
  const home = { N: 40, F: 120, P: 20, Imp: 0, cntF: 20, capF: 21, beds: 44 };
  const rc = (t) => [{ N: 30, F: 600, P: 28, Imp: 0, cntF: 15, capF: 16, beds: 34, t }];
  const ts = [1, 2, 4, 8, 12, 16, 20, 24, 28, 32, 40], H = 24;
  const qs = ts.map((t) => qOf(home, rc(t), { H }));
  ok(qs.every((x) => isFinite(x) && x >= 0), '② 길이 겨울 남은 날(H=24)을 넘어도 q 유한 · 0 이상', qs.map((x) => +x.toFixed(2)));
  ok(dec(qs), '② 길이 길수록 떠남은 줄기만 한다');
  const fq = []; for (let t = 1; t <= 12.001; t += 0.1) fq.push(qOf(home, rc(t), { H }));
  let jump = 0; for (let i = 1; i < fq.length; i++) jump = Math.max(jump, fq[i - 1] - fq[i]);
  ok(jump < 1, '② 길이 0.1 날 늘 때마다 q 가 1 명 넘게 튀지 않는다(최대 ' + jump.toFixed(2) + ' 명)');
  ok(qs[qs.length - 1] < 1e-6 || qs[qs.length - 1] <= qs[0], '② 겨울이 끝나기 전에 못 닿는 길은 후보가 못 된다', qs[qs.length - 1]);
}
// ③ 짐 25 kg — 정본 `_t1080Pack`(server/villages.js)을 같은 호스트로 부른다: 남는 사람 1인 몫(곳간 ÷ 남는 수)이 줄어드는가
{
  const T = spawnSync(process.execPath, [path.join(__dirname, 't1641-corners.js'), '--pack'], { encoding: 'utf8', env: Object.assign({}, process.env, { T1641_LEAVE_MBMC: '1' }), timeout: 120000 });
  let o = null; try { o = JSON.parse(String(T.stdout).trim().split('\n').pop()); } catch (e) { o = { err: String(T.stderr).slice(-300) }; }
  ok(o && !o.err && o.on.ratio >= 1 - 1e-9, '③ 켬(제 몫만 진다): 남는 사람 1인 몫 ÷ 떠나기 전 1인 몫 ≥ 1', o);
  ok(o && !o.err && o.old.ratio < 1, '③ 대조 — 종전 짐 셈(떠나는 수로 나눔)은 남는 사람 몫을 깎는다', o && o.old);
}
// ④ 껐다 켜기 사이에 쌓인 소수 몫
{
  const run = (on, acc) => { const r = spawnSync(process.execPath, [__filename, '--acc', String(acc)], { encoding: 'utf8', env: Object.assign({}, process.env, on ? { T1641_LEAVE_MBMC: '1' } : {}), timeout: 120000 }); try { return JSON.parse(String(r.stdout).trim().split('\n').pop()); } catch (e) { return { err: String(r.stderr).slice(-300) }; } };
  const a = run(true, 0.37);        // 켬: 0.37 에서 시작해 날마다 쌓는다
  const carried = a.acc;
  const b = run(false, carried);    // 끔: 같은 칸(저장 줄이 칸째 싣는다)을 만지지 않는다
  const c = run(true, carried);     // 다시 켬: 남은 몫에서 이어 쌓는다
  ok(a.on === true && b.on === false && c.on === true, '④ 세 판의 손잡이 켬 · 끔 · 켬', [a.on, b.on, c.on]);
  ok(carried != null && carried > 0.37 - 1e-9, '④ 켬에서 소수 몫이 쌓인다(0.37 → ' + carried + ')');
  ok(b.acc === carried, '④ 끔 동안 소수 몫은 지워지지도 잘리지도 않는다', { 끔_뒤: b.acc, 켬_앞: carried });
  ok(c.afterLeave != null && c.acc >= carried - 1e-9, '④ 다시 켜면 그 몫에서 이어 쌓는다', c);
}
console.log(`\n코너 ${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);

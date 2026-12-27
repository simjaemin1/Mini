#!/usr/bin/env node
// @regress
// @bait 2
// === scripts/test-t2423-all-vein.js — 광맥 답은 155걸음 안의 온 광맥 칸 가운데 걸음 + 캐는 분이 가장 짧은 칸 (T2423) ===
// ★왜 [지시 T2423 · 보고/T2412 6절] 종전은 손님에게 가장 가까운 칸과 마을에 가장 가까운 칸 둘만 견줘, 몇 걸음 뒤의 진한 칸 · 셋째 광맥을 두고 몇 배 느린 칸을 답했다(온 마을 표 145/281).
// 존 아이(새 세계 · 어촌1):
//   ① 다섯 자리 · 광석 셋 · 모자란 수 1 이나 5 — 답의 분 = 둘레 155걸음을 다 훑어 센 가장 짧은 분(하네스가 따로 훑음) · 없으면 답도 마을 쪽뿐
//   ② 같은 물음에서 광석 물음과 광맥 물음의 걸음이 같음 · 끔보다 느린 답 0 · 빨라진 답이 있음
//   ③ 답한 길을 따라 걸으며 다시 물으면 같은 칸 · 걸음이 줄기만 함 · 끝에서 "여기"
//   ④ 한 칸 옆에서 물어도 모두 분이 한 걸음 몫만큼만 다름(튀지 않음)
//   ⑤ 캐다 만 칸 — 그 칸이 답이면 캔 몫을 빼고 그 말도 함 · 먼 나쁜 캐다 만 칸으로는 안 끌려감 · 다 판 칸은 답이 아님
//   ⑥ 둘레 밖(마을에서 200걸음 넘게)에서 물어도 마을 가운데에서 가장 빠른 칸을 답함
//   ⑦ 끔(`T2423_ALL_VEIN=0`) = 다 훑은 것보다 느린 답이 남음(종전) · 마을을 안 실은 물음은 켬에서도 종전
// 미끼: ㉠ 첫 칸을 붙들자마자 멈춤 → ① · ㉡ 마을 쪽은 가장 가까운 칸 → ⑥
'use strict';
if (require.main === module) require('./lib-port').noCentral();
const path = require('path'), fs = require('fs'), { spawn } = require('child_process');
const LB = require('./lib-bait');
const ROOT = path.join(__dirname, '..'), ZFILE = path.join(ROOT, 'server', 'zone.js'), J = JSON.stringify;
const BAIT = [['if (todo.length || !q.best) return;\n    let lim = 0;', 'if (!q.best) return;\n    todo.length = 0; bl.clear(); let lim = 0;'], ["{ S.goal = _t2423Goal({}, items,", "if (0) { S.goal = _t2423Goal({}, items,"]];

if (process.env.T2423_CHILD) {
  const arm = process.env.T2423_CHILD, TMP = path.join(require('./lib-tmp').dir('t2423'), `w-${arm}-${process.pid}.db`), out = { bait: [0, 0] }, got = [];
  Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(require('./lib-port').port(46250)), DB_PATH: TMP, ENABLE_VILLAGES: '1', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0', VILLAGE_MAX: '6' });
  if (arm === 'off') process.env.T2423_ALL_VEIN = '0'; else delete process.env.T2423_ALL_VEIN;
  const M = require('module'), c0 = M.prototype._compile;   // 존 글자 끝에 쓸 함수를 내는 줄만 더한다(제품 0줄) · 미끼 판은 한 곳씩 바꿈
  M.prototype._compile = function (src, f) {
    if (f === ZFILE) { if (arm === 'bait') BAIT.forEach((b, i) => { const r = LB.swap(src, b[0], b[1]); out.bait[i] = r.n; src = r.src; }); src += '\nglobalThis.__t2423 = { dig: _t2365Dig, goal: _t2358VeinGoal, ans: _t2412Ans };\n'; }
    return c0.call(this, src, f);
  };
  console.log = console.warn = console.error = () => {};
  const H = require(ZFILE).__testBind(), X = globalThis.__t2423, C = (t) => t * 32 + 16, IT = ['ore_copper', 'ore_gold', 'ore_silver'];
  const g = { pid: 's1', playerId: 'q', id: 'q', name: 'q', x: 0, y: 0, isNpc: false, hunger: 50, thirst: 60, hp: 100, maxHp: 100, inventory: {}, equipment: [], equipSlots: {}, craftSkill: {}, oreLedger: {}, toolItems: [], ws: { readyState: 1, send: (s) => got.push(JSON.parse(s)) } };
  H.players.set('s1', g);
  const ask = (kind, item, c, vid, n) => { g.x = C(c[0]); g.y = C(c[1]); H._t2262Last.clear(); const m0 = got.length; H._t2262Ask(g, Object.assign({ kind, item }, vid == null ? {} : { vid }, n == null ? {} : { n })); for (let i = 0; i < 4e5 && H._t2262Q.length; i++) H._t2262Tick(50); return got.slice(m0).filter((m) => m.type === 'reach_hint').pop(); };
  const free = (x, y) => { for (let r = 0; r < 20; r++) for (let dx = -r; dx <= r; dx++) for (let dy = -r; dy <= r; dy++) if (Math.max(Math.abs(dx), Math.abs(dy)) === r && !H.isTerrainBlockedLocal(C(x + dx), C(y + dy))) return [x + dx, y + dy]; return null; };
  const tot = (q, n) => (q ? q.walk + (q.first >= 0 ? q.first : q.one) + q.one * (n - 1) - q.dug : null);
  const scan = (c, n) => {   // 둘레 155걸음을 다 훑어 광석마다 가장 짧은 분(제품의 멈춤 · 조각 셈을 안 씀)
    const best = {}, G = IT.map((k) => [k, X.goal(k)]), S = H._t2262Open(C(c[0]), C(c[1]), true, 155, null);
    S.goal = (x, y) => { const d = S.dist[(y - S.oy) * S.N + (x - S.ox)]; for (const [k, q] of G) if (q(x, y)) { const t = tot(X.ans(g, k, x, y, d, 0), n); if (t != null && !(best[k] && best[k][0] <= t)) best[k] = [t, x, y]; } return null; };
    H._t2262Run(S, Infinity); return best;
  };
  try {
    const v = H.SimVillages.clientVillages().find((q) => q.name === '어촌1'), at = (dx, dy) => free(v.cx + dx, v.cy + dy);
    out.rows = []; for (const [dx, dy, n] of arm === 'bait' ? [[0, 80, 1], [80, 0, 1]] : [[0, 0, 5], [80, 0, 1], [-80, 0, 1], [0, 80, 1], [0, -80, 5]]) {
      const c = at(dx, dy), B = scan(c, n), L = ask('ores', IT.join(','), c, v.id, Object.fromEntries(IT.map((k) => [k, n]))).list;
      for (const k of IT) { const q = L[k], b = ask('vein', k, c, v.id, n); out.rows.push([`${dx},${dy}`, k, n, q ? +tot(q, n).toFixed(2) : null, q ? q.steps : 0, b.ok ? b.steps : 0, B[k] ? +B[k][0].toFixed(2) : null]); }
    }
    const mid = at(0, 0), away = [[260, 0], [0, 260], [-260, 0], [0, -260]].map(([x, y]) => at(x, y)).filter(Boolean), M0 = scan(mid, 1);   // ⑥ 마을 가운데의 가장 빠른 칸
    out.far = []; for (const c of away) { const own = scan(c, 1); for (const k of IT) { if (own[k] || !M0[k]) continue; const b = ask('vein', k, c, v.id); out.far.push([k, !!b.ok, b.ok && +(tot(X.ans(g, k, Math.floor(b.ex / 32), Math.floor(b.ey / 32), 0, 0), 1)).toFixed(2), +tot(X.ans(g, k, M0[k][1], M0[k][2], 0, 0), 1).toFixed(2)]); } }
    const s80 = at(0, 80); out.no = ask('ores', IT.join(','), s80).list;
    if (arm === 'on') {
      const k = 'ore_gold', w = ask('vein', k, s80, v.id), ex = Math.floor(w.ex / 32), ey = Math.floor(w.ey / 32), one = (c) => tot(ask('ores', k, c, v.id).list[k], 1);
      const S = H._t2262Open(C(s80[0]), C(s80[1]), true, 400, (x, y) => (x === ex && y === ey ? [x, y] : null)); H._t2262Run(S, Infinity); const P = S.res.path;
      out.walk = []; for (let i = 0; i < P.length; i += 13) { const b = ask('vein', k, P[i], v.id); out.walk.push([b.steps, b.ex === w.ex && b.ey === w.ey]); }
      out.here = ask('vein', k, P[P.length - 1], v.id).here;
      out.jump = 0; const at80 = Array.from({ length: 9 }, (_, i) => (H.isTerrainBlockedLocal(C(s80[0] + i), C(s80[1])) ? null : one([s80[0] + i, s80[1]]))); for (let i = 1; i < 9; i++) if (at80[i] != null && at80[i - 1] != null) out.jump = Math.max(out.jump, Math.abs(at80[i] - at80[i - 1]));
      const key = ex + '_' + ey, t0 = one(s80); H.minedCells.set(key, { s: 1000, w: 30 }); X.dig.set('q', [key]);
      const d = ask('vein', k, s80, v.id); out.dig = [d.dig || null, d.ex === w.ex && d.ey === w.ey, +(t0 - one(s80)).toFixed(2)];
      //   나쁜 캐다 만 칸 = 끔이 답하던 가까운 칸 대신 — 다 훑은 칸 가운데 가장 느린 것
      let bad = null; const G = X.goal(k), A = H._t2262Open(C(s80[0]), C(s80[1]), true, 155, null); A.goal = (x, y) => { if (G(x, y)) { const t = tot(X.ans(g, k, x, y, 0, 0), 1); if (!bad || t > bad[0]) bad = [t, x + '_' + y]; } return null; }; H._t2262Run(A, Infinity);
      H.minedCells.delete(key); H.minedCells.set(bad[1], { s: 1000, w: 55 }); X.dig.set('q', [bad[1]]);
      const e = ask('vein', k, s80, v.id); out.bad = [e.ex === w.ex && e.ey === w.ey, e.dig || null, +bad[0].toFixed(1), +t0.toFixed(1)];
      H.minedCells.delete(bad[1]); X.dig.delete('q'); H.minedCells.set(key, { s: 0, w: 0 }); const z = ask('vein', k, s80, v.id); out.gone = [!!z.ok, z.ex === w.ex && z.ey === w.ey]; H.minedCells.delete(key);
    }
  } catch (e) { out.err = String(e && e.stack || e).slice(0, 600); }
  for (const s of ['', '-wal', '-shm']) { try { fs.unlinkSync(TMP + s); } catch (e) {} }
  process.stdout.write('@@' + J(out) + '\n'); process.exit(0);
}

let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const run = (arm) => new Promise((res) => {
  const c = spawn(process.execPath, ['--experimental-sqlite', __filename], { cwd: ROOT, env: Object.assign({}, process.env, { T2423_CHILD: arm }) }); let o = '', e = '';
  c.stdout.on('data', (b) => { o += b; }); c.stderr.on('data', (b) => { e += b; });
  c.on('close', () => { const l = o.split('\n').find((x) => x.startsWith('@@')); res(l ? JSON.parse(l.slice(2)) : { err: e.slice(-400) }); });
});
const slow = (o) => o.rows.filter((r) => r[6] != null && !(r[3] <= r[6] + 0.03));   // 다 훑은 것보다 느린 답(반올림 셋 몫 0.03분)
const farBad = (o) => o.far.filter((r) => !r[1] || r[2] > r[3] + 1.4);   // 155걸음 = 1.3분 — 걸음 몫을 넘게 느린 칸
(async () => {
  const [A, F, B] = await Promise.all(['on', 'off', 'bait'].map(run));
  ok(!A.err && A.rows.length === 15 && A.rows.filter((r) => r[6] != null).length >= 9 && !slow(A).length, '① 다섯 자리 · 광석 셋 — 답의 분 = 155걸음을 다 훑은 가장 짧은 분', A.err || `견줄 답 ${A.rows.filter((r) => r[6] != null).length} · 느린 답 ${J(slow(A))}`);
  if (!A.err && !F.err) {
    const fast = A.rows.filter((r, i) => r[3] != null && r[3] < F.rows[i][3] - 0.02).length, worse = A.rows.filter((r, i) => (r[3] == null) !== (F.rows[i][3] == null) || r[3] > F.rows[i][3] + 0.02);
    ok(A.rows.every((r) => Math.abs(r[4] - r[5]) <= 1) && !worse.length && fast >= 6, '② 두 물음의 걸음 같음 · 끔보다 느린 답 0', `빨라진 답 ${fast}/${A.rows.length} · 느린 답 ${J(worse)}`);
    ok(A.walk.length > 3 && A.walk.every((s, i) => s[1] && (!i || s[0] < A.walk[i - 1][0])) && A.here === true, '③ 길을 따라가며 다시 물어도 같은 칸 · 걸음이 줄기만 함 · 끝에서 "여기"', A.walk.map((s) => s[0]).join(' → '));
    ok(A.jump <= 1 / 120 + 0.04, '④ 한 칸 옆의 답은 한 걸음 몫만큼만 다름', `${A.jump.toFixed(3)}분`);
    ok(!!A.dig[0] && A.dig[0].w === 30 && A.dig[1] && Math.abs(A.dig[2] - 0.5) < 0.02, '⑤ 답이 캐다 만 칸이면 캔 몫 0.5분을 빼고 그 말도 함', J(A.dig));
    ok(A.bad[0] && !A.bad[1] && A.bad[2] > A.bad[3] + 5, '⑤ 느린 캐다 만 칸(55/60)으로는 안 끌려감', J(A.bad));
    ok(A.gone[0] && !A.gone[1], '⑤ 다 판 칸은 답이 아님', J(A.gone));
    ok(A.far.length >= 2 && !farBad(A).length, '⑥ 둘레 밖에서 물어도 마을에서 가장 빠른 칸', J(A.far));
    ok(slow(F).length >= 6 && farBad(F).length > 0 && J(F.no) === J(A.no), '⑦ 끔 = 종전(느린 답이 남음) · 마을을 안 실은 물음은 켬에서도 종전', `끔 느린 답 ${slow(F).length} · 마을 쪽 ${farBad(F).length}`);
  } else ok(false, '끔 판', F.err);
  console.log('\n미끼');
  ok(!B.err && B.bait[0] === 1 && slow(B).length > 0, '미끼 ㉠ 첫 칸을 붙들자마자 멈춤 → ① 빨강 — 바꾼 자리 1곳', B.err || J([B.bait[0], slow(B)]));
  ok(!B.err && B.bait[1] === 1 && farBad(B).length > 0, '미끼 ㉡ 마을 쪽은 가장 가까운 칸 → ⑥ 빨강 — 바꾼 자리 1곳', B.err || J([B.bait[1], farBad(B)]));
  console.log(`\n${fail ? '✗' : '✓'} ${pass} 통과 · ${fail} 실패`); process.exit(fail ? 1 : 0);
})();

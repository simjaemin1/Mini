// (@regress 없음 — 계측 훅 · T1823 · 버릴 트리의 `globalThis.__t1823(...)`(t1641Leave 안 · q* 셈 뒤) 에서 읽기만 · 세계에 안 씀)
//   한 줄 = 그날 몫 c(N) < 1 이거나 q* > 0 이거나 후보 0 인 마을-날:
//   [d, 마을, N, H, 곳간 날치(F/N), c(N), cF(N), cB(N), 침상, 후보 수, q*, g0, nGo, 못 먹은 입(그 팔의 읽기 · 없으면 null), share 입 N(1−c), 빚 가운데, 빚 최대, D, 짐,
//    가장 나은 곳 들은 몫 min(cF,cB)(n = N+add+1), 그곳 걸음 날 t, 가장 가까운 곳 t, 빚 가장 작은 사람의 최선 득 MB − MC, 그 사람의 MB, MC]
'use strict';
const OUT = process.env.T1823_OUT;
if (OUT) {
  const fs = require('fs'); const rows = [];
  const R = (x) => (Number.isFinite(+x) ? +(+x).toPrecision(5) : null);
  let E = null;
  globalThis.__t1823 = function (v, day, M, cands, ds, Q, nGo, D, pack, U, mouths) {
    try {
      const cN = M.c(M.N), q = Q ? Q.q : 0;
      if (!(cN < 1 - 1e-9 || q > 0 || !cands.length)) return;
      if (!E) E = require(require('path').join(process.cwd(), 'sim', 'economy-sim.js'));
      let bc = -1, bt = null, tmin = Infinity;
      for (const u of cands) { const n = u.M.N + (u.add || 0) + 1; const cc = Math.min(u.M.cF(n), u.M.cB(n)); if (cc > bc) { bc = cc; bt = u.t; } if (u.t < tmin) tmin = u.t; }
      let dmed = null, dmax = null, gmin = null, mb = null, mc = null;
      if (ds && ds.length) {
        const s = ds.map((x) => Math.max(0, x || 0)).sort((a, b) => a - b); dmed = s[s.length >> 1]; dmax = s[s.length - 1];
        const d0 = s[0]; mc = E.t1641Fed(M.H, d0, D, cN); let bb = -Infinity;
        for (const u of cands) { const n = u.M.N + (u.add || 0) + 1; const b = E.t1641MB(M.H, d0, D, u.t, pack, u.M.cF(n, -E.t1666Left(M.H, u.t, pack)), u.M.cB(n), true); if (b > bb) bb = b; }
        mb = bb; gmin = bb - mc;
      }
      rows.push([day | 0, v.name, M.N, R(M.H), R(M.F / M.N), R(cN), R(M.cF(M.N)), R(M.cB(M.N)), M.beds === Infinity ? -1 : R(M.beds), cands.length, R(q), Q ? R(Q.g0) : null, nGo,
        mouths == null ? null : R(mouths), R(M.N * Math.max(0, 1 - cN)), R(dmed), R(dmax), R(D), R(pack), R(bc), R(bt), tmin === Infinity ? null : R(tmin), R(gmin), R(mb), R(mc)]);
    } catch (e) { rows.push(['err', String(e && e.message)]); }
  };
  process.on('exit', () => fs.writeFileSync(OUT, JSON.stringify({ cols: ['d', 'v', 'N', 'H', 'Fd', 'cN', 'cF', 'cB', 'beds', 'nc', 'q', 'g0', 'nGo', 'mouth', 'shareM', 'dmed', 'dmax', 'D', 'pack', 'bestC', 'bestT', 'tmin', 'g', 'mb', 'mc'], rows })));
}

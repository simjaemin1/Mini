// (@regress 없음 — 계측 훅 · 러너 밖 · T1674 할 일 1 · 2 · 4 · 판정 0 · 제품 무접촉)
// === scripts/t1674-leave.cjs — 켬 떠남 셈(t1641Leave · t1652Q)의 속 칸을 마을 × 날마다 적는다 · 넘침을 짐 넣은 몫으로 다시 잰다 — 읽기만 ===
//   존 아이가 `sim/economy-sim.js` 를 읽는 순간 메모리 안 글자에 호출을 끼운다(앵커가 글자 그대로 한 번씩 없으면 던진다). 세계에 쓰는 것 0.
//     ① t1652Q 의 k 마다 — 득(MB − MC) · MC · 고른 받는 곳 · 고른 빚
//     ② t1641Leave 의 q* 뒤 — 지평 H · 곳간 F · 거둠 P · 들여옴 · 침상 · 집 몫 c(N) · 받는 곳 후보마다 첫 득(빚 0 · 1 사람) · 들은 날 · 장부(H 날 들어올 것 · 썩음 율 · 오늘 먹음 · 썩음 · 밭 거둠)
//     ③ 떠나는 사람마다 — 짐 넣은 들은 몫(식과 같은 n · 남은 짐을 받는 곳 곳간에) · ④ 닿을 때 짐 넣은 닿은 몫 → 넘침2
//     ⑤ 마을 날 끝 — 늙어 죽음 누계(`_natDeadTot`)
//   T1674_OUT=<파일.json.gz>
'use strict';
const OUT = process.env.T1674_OUT;
if (OUT && /zone\.js$/.test(process.argv[1] || '')) {
  const path = require('path'), fs = require('fs'), zlib = require('zlib'), Module = require('module');
  const EF = path.join(process.cwd(), 'sim', 'economy-sim.js');
  const R3 = (x) => (x == null || !isFinite(x)) ? null : Math.round(x * 1000) / 1000;
  const rows = [], arr = [], nat = {};
  let gs = null;
  globalThis.__t1674 = {
    g(k, bb, mc, bu, bg) { if (gs && k < 400) gs.push([R3(bb), R3(mc), bu && bu.key && bu.key.name, bg ? R3(bg.d) : null]); },
    q0() { gs = []; },
    leave(v, day, M, cands, Q, H, ds, packFE, X) {
      const pack = Math.min(M.F / M.N, packFE), D = X.t1197DieDays();
      const cs = [];
      for (const u of cands) {
        const n = u.M.N + (u.add || 0) + 1, left = X.t1666Left(H, u.t, pack);
        const cu = u.M.cF(n, -left), cb = u.M.cB(n);
        const mb = X.t1641MB(H, 0, D, u.t, pack, cu, cb, true), mc = X.t1641Fed(H, 0, D, M.c(M.N, 0));
        const hr = u.hd;
        cs.push([u.key.name, R3(u.t), hr, R3(u.M.N), u.add || 0, R3(Math.min(cu, cb)), R3(mb - mc)]);
      }
      let lead = null;
      try { lead = X.lead(v, day, H); } catch (e) { lead = { err: String(e && e.message) }; }
      const nd = ds.filter((x) => x > 0).length, md = ds.length ? ds.reduce((s, x) => s + x, 0) / ds.length : 0;
      rows.push({ d: day | 0, v: v.name, N: M.N, H: R3(H), F: R3(M.F), P: R3(M.P), Imp: R3(M.Imp), cntF: R3(M.cntF), capF: R3(M.capF), beds: M.beds === Infinity ? null : R3(M.beds),
        cN: R3(M.c(M.N, 0)), cF: R3(M.cF(M.N, 0)), cB: R3(M.cB(M.N)), c1: R3(M.c(M.N - 1, pack)), pack: R3(pack), nd, md: R3(md),
        q: R3(Q.q), g0: R3(Q.g0), gs, cs, lead, season: X.season(day) });
      gs = null;
    },
    sent(p, v, dest, out, Q, M, H, packFE, X, day) {
      const cu = Q.cand.get(dest); if (!cu) return;
      let same = 0; for (let i = 0; i < out; i++) if (Q.order[i] === dest) same++;
      const pack = Math.min(M.F / M.N, packFE), left = X.t1666Left(H, cu.t, pack);
      const n = cu.M.N + (cu.add || 0) + same + 1;
      p._t1674Left = left; p._t1674Exp = Math.min(cu.M.cF(n, -left), cu.M.cB(n)); p._t1674From = v.name; p._t1674D = day | 0;
    },
    arr(p, u, day, M) {
      if (!p || p._t1674Exp == null) return;
      const n = u.npcs.length + 1, left = p._t1674Left || 0;
      const got = M ? Math.min(M.cF(n, -left), M.cB(n)) : null, got0 = M ? Math.min(M.cF(n), M.cB(n)) : null;
      arr.push([day | 0, p._t1674D, p._t1674From, u.name, R3(p._t1674Exp), R3(got), R3(got0), R3(left), got != null && got < p._t1674Exp - 1e-9 ? 1 : 0, p._t1652Over ? 1 : 0]);
      delete p._t1674Exp; delete p._t1674Left;
    },
    nat(v, day) { nat[v.name] = [day | 0, v._natDeadTot || 0, v._deadTot || 0, v._fdDeadTot || 0]; if (!nat.__d) nat.__d = {}; const k = v.name; (nat.__d[k] || (nat.__d[k] = [])).push([day | 0, v._natDeadTot || 0]); },
  };
  const LEAD = `
globalThis.__t1674X = {
  t1641Fed, t1641MB, t1666Left, t1197DieDays,
  season(d) { const C = _t1149C(); return C && typeof C.seasonOf === 'function' ? C.seasonOf(d) : null; },
  lead(v, d0, H) {
    const R = v._t1452; if (!R) return null;
    const Y = _t1437Year(d0), F = R.hL < Y ? _t1419Parts(v, d0) : null, Cal = _t1149C(), cv = _t1452Cv(v, d0 - 1);
    let inn = 0; const h = Math.max(1, Math.round(H));
    for (let d = d0; d < d0 + h; d++) { const s = Cal && typeof Cal.seasonOf === 'function' ? Cal.seasonOf(d) : 'spring'; inn += _t1452In(v, R, d, d0, Y, F, s, cv); }
    return { inH: Math.round(inn * 1000) / 1000, rho: Math.round(R.rho * 1e6) / 1e6, eat: Math.round(R.eat * 1000) / 1000, rot: Math.round(R.rot * 1000) / 1000, S0: Math.round(R.S * 1000) / 1000, farm: Math.round(((v._t368FoodTot || 0) - R.fT) * 1000) / 1000, hL: R.hL };
  },
};
`;
  function patch(src) {
    const cnt = (s, a) => s.split(a).length - 1;
    const MF = src.includes('M: t1641M(Object.assign({ H }, r)) });') ? 't1641M' : 't1652Model';   // ★[T1752] 줄 → 모형이 t1641M 으로 바뀐 뒤에도(Ⓓ 모형을 같이 읽는다) · 옛 나무는 t1652Model
    const A = {
      q0: '  const kMax = Math.min(M.N, ds.length);\n',
      g: '    if (k === 0) g0 = bb;\n',
      lv: '  v._t1641Q = Q.q; _t1641Stat.qSum += Q.q;\n',
      st: '    _t1652SentAdd(v, dest, day);\n',
      ar: '  delete p._t1652Exp;\n}',
      dy: '  // 7) 직업 자율 전환',
      cd: '    out.push({ key: u, t, add: _t1652SentSince(v, u, r.d | 0), M: ' + MF + '(Object.assign({ H }, r)) });\n',
    };
    for (const a of Object.values(A)) { const c = cnt(src, a); if (c !== 1) throw new Error('t1674-leave 앵커가 ' + c + '번: ' + a.slice(0, 60)); }
    src = src.replace(A.q0, A.q0 + '  globalThis.__t1674.q0();\n');
    src = src.replace(A.g, '    globalThis.__t1674.g(k, bb, bg ? t1641Fed(H, bg.d, D, cH) : null, bu, bg);\n' + A.g);
    src = src.replace(A.lv, A.lv + '  globalThis.__t1674.leave(v, day, M, cands, Q, H, ds, packFE, globalThis.__t1674X);\n');
    src = src.replace(A.st, '    globalThis.__t1674.sent(p, v, dest, out, Q, M, H, packFE, globalThis.__t1674X, day);\n' + A.st);
    src = src.replace(A.ar, '  { const _r = u && _t1641Row(u); globalThis.__t1674.arr(p, u, day, _r ? ' + MF + '(Object.assign({ H: t1297NeedDays(day, u) }, _r)) : null); }\n' + A.ar);
    src = src.replace(A.cd, '    out.push({ key: u, t, add: _t1652SentSince(v, u, r.d | 0), hd: r.d | 0, lag, M: ' + MF + '(Object.assign({ H }, r)) });\n');
    src = src.replace(A.dy, '  globalThis.__t1674.nat(v, day);\n' + A.dy);
    return src + LEAD;
  }
  const _p = Module._extensions['.js'];
  Module._extensions['.js'] = function (m, filename) {
    if (filename === EF) { const _c = m._compile; m._compile = function (src, fn) { return _c.call(this, patch(src), fn); }; }
    return _p(m, filename);
  };
  process.on('exit', () => { try { fs.writeFileSync(OUT, zlib.gzipSync(JSON.stringify({ rows, arr, arrCols: ['d', 'd0', 'from', 'to', 'exp2', 'got2', 'got0', 'left', 'over2', 'over1'], nat: nat.__d || {} }))); } catch (e) { /* 관찰 실패 무시 */ } });
}

// (@regress 없음 — 계측 훅 · 러너 밖 · T1666 할 일 1 "먼저 · 표" · 판정 0 · 제품 무접촉)
// === scripts/t1666-recount.cjs — T1656 다시 셈 판(T1652 켬 세계 · `T1452_SHADOW=1`)에 얹어, 떠남 셈을 가 → 가 + 나 → 가 + 나 + 다 → + 라 로 곁에서 다시 센다 — 읽기만 ===
//   쓰는 법: `T1666_OUT=<파일.json.gz>` + `scripts/t1656-run.sh` 판틀에 `--require` 로 싣는다(RECOUNT=1 자리에 이 파일 · `scripts/t1666-run.sh`).
//   존 아이가 `sim/economy-sim.js` 를 읽는 순간 메모리 안 글자에 호출을 끼운다(앵커가 글자 그대로 한 번씩 없으면 던진다 · 디스크 0 글자).
//   장부 줄(마을 × 날) = 오늘 곳간에서 한 해 창(T1619 `rel` 그대로) 동안 날마다 들어올 것: 거둠 줄(심어 둔 밭 + 흐름 — T1656 과 같이 W(n) 에 건다) · 길 위 짐(사람 수와 무관) · 썩음 율 rho
//   몫(먹을 것 조각 · 하루치 단위):
//     L  (T1656) : (곳간 − 짐 + H 날 들어올 것 − 썩을 것) ÷ (n × H) · 짐은 MB 에 따로 · W(n) = T1652 나
//     가          : L 그대로 · 남은 짐은 받는 곳 곳간에 넣어 n 명이 고르게(따로 안 더한다 — 서버 `_t1080Arrive` 가 짐을 받는 곳 곳간에 붓는다)
//     가 + 나     : W(n) — 양쪽 같은 함수: 노는 손(`_idleFrac` × N)이 제 마을 빈 식량 자리를 먼저 메운 W* = min(capF, cntF + 노는 손) · W(n) = min(n, capF, W* + max(0, n − N))
//     가 + 나 + 다 : 지평 H 를 안 읽는다 — c(n) = min(1, min_k (곳간 + k 날까지 들어올 것 − 썩을 것) ÷ (n × k)) · k = 1 … 창 · 몫을 재는 날 수 T = 한 해(MB · MC 둘 다)
//     + 라        : 득 − 걷는 날 × 집 1인 하루 거둠(장부 거둠 줄 창 평균 ÷ N)
//   T1666_OUT=<파일.json.gz>
'use strict';
const OUT = process.env.T1666_OUT;
if (OUT && /zone\.js$/.test(process.argv[1] || '')) {
  const path = require('path'), fs = require('fs'), zlib = require('zlib'), Module = require('module');
  const ROOT = process.cwd(), EF = path.join(ROOT, 'sim', 'economy-sim.js');
  const R3 = (x) => (x == null || !isFinite(x)) ? null : Math.round(x * 1000) / 1000;
  const ids = new WeakMap(); let seq = 0;
  const pid = (p) => { let i = ids.get(p); if (i == null) { i = ++seq; ids.set(p, i); } return i; };
  const recs = new Map();   // 마을 이름 → Map(날 → 장부 줄)
  const days = [], deps = [], qs = [], xlog = [];
  const XV = new Set(['농촌8', '어촌4', '농촌4']);
  const VAR = ['L', 'ga', 'gana', 'ganaAll', 'ganada', 'ganadara'];
  const recAt = (name, d) => { const m = recs.get(name); if (!m) return null; for (let x = d; x >= d - 70; x--) if (m.has(x)) return m.get(x); return null; };
  // 변형 모형 — M = t1652Model 결과(N · F · H · cntF · capF · free · beds · bR · cB) · rec = 장부 줄 · I = 노는 손
  function mkV(M, rec, mode, U) {
    if (!rec) return null;
    const N = M.N, H = M.H, cntF = M.cntF, capF = M.capF, F = M.F;
    let W;
    if (mode.W === 'cur') W = M.W;
    else { const I = mode.W === 'all' ? N : Math.max(0, rec.idle || 0); const Ws = Math.min(capF, cntF + I); W = (n) => Math.max(0, Math.min(n, capF, Ws + Math.max(0, n - N))); }
    const s = (n) => cntF > 0 ? W(n) / cntF : 1;
    const memo = new Map();
    let cF;
    if (mode.c === 'H') {
      const hv = rec.hv / U, fx = rec.fx / U, rot = rec.rot / U;
      cF = (n, dF) => n <= 0 ? 1 : Math.min(1, Math.max(0, Math.max(0, F - (dF || 0)) / H + fx + hv * s(n) - rot) / n);
    } else {
      const K = rec.K, hr = rec.harv, fxa = rec.fixed, rho = rec.rho;
      cF = (n, dF) => {
        if (n <= 0) return 1;
        const key = n + '|' + (dF || 0); const m = memo.get(key); if (m != null) return m;
        const sn = s(n); let x = Math.max(0, F - (dF || 0)), lo = Infinity;
        for (let k = 1; k <= K; k++) { x = x - rho * Math.max(0, x) + (fxa[k - 1] + sn * hr[k - 1]) / U - n; const r = 1 + x / (n * k); if (r < lo) lo = r; }
        const c = Math.max(0, Math.min(1, lo)); memo.set(key, c); return c;
      };
    }
    const c = (n, dF) => n <= 0 ? 1 : Math.min(cF(n, dF), M.cB(n));
    return { N, cF, cB: M.cB, c, W, s };
  }
  function MBv(T, d, D, t, pack, cu, cb, pooled, Fed) {
    const tt = Math.min(Math.max(0, t), T), dArr = d + Math.max(0, tt - pack), rest = T - tt;
    if (!(D > d)) return 0;
    const left = Math.max(0, pack - tt), c2 = rest > 0 ? Math.min(1, pooled ? cu : cu + left / rest, cb == null ? 1 : cb) : 0;
    const w = Math.max(0, (D - dArr) / (D - d));
    return w * Fed(rest, dArr, D, c2);
  }
  const MODES = {
    L: { W: 'cur', c: 'H', pooled: false }, ga: { W: 'cur', c: 'H', pooled: true }, gana: { W: 'na', c: 'H', pooled: true }, ganaAll: { W: 'all', c: 'H', pooled: true },
    ganada: { W: 'na', c: 'tight', pooled: true }, ganadara: { W: 'na', c: 'tight', pooled: true, ra: true },
  };
  // 변형 하나의 셈 거리 — 집 · 받는 곳 모형 · T · 라 값
  function setup(v, day, M, cands, I, name) {
    const mode = MODES[name], U = I.U, recH = recAt(v.name, day | 0); if (!recH) return null;
    const hm = mkV(M, recH, mode, U); if (!hm) return null;
    const T = mode.c === 'H' ? M.H : recH.Y;
    const ra = mode.ra ? (recH.hsum / recH.K / U) / Math.max(1, M.N) : 0;
    const cs = [];
    for (const u of cands) { const r = recAt(u.key.name, u.rd != null ? u.rd : (day | 0)); const um = mkV(u.M, r, mode, U); if (um) cs.push({ key: u.key, t: u.t, add: u.add || 0, um }); }
    return { mode, hm, T, ra, cs, cand: new Map(cs.map((c) => [c.key, c])) };
  }
  function gainOf(S, k, d, D, pack, dest, j, Fed) {
    const cu = S.cand.get(dest); if (!cu) return null;
    const n = cu.um.N + cu.add + j + 1, tt = Math.min(Math.max(0, cu.t), S.T), left = Math.max(0, pack - tt);
    const mc = Fed(S.T, d, D, S.hm.c(S.hm.N - k, k * pack));
    const cu0 = S.mode.pooled ? cu.um.cF(n, -left) : cu.um.cF(n);
    return MBv(S.T, d, D, cu.t, pack, cu0, cu.um.cB(n), S.mode.pooled, Fed) - S.ra * tt - mc;
  }
  function qOf(S, ds, D, pack, Fed) {
    const gm = new Map(); for (const d of ds) { const x = Math.max(0, d || 0); gm.set(x, (gm.get(x) || 0) + 1); }
    const G = [...gm.entries()].map(([d, n]) => ({ d, n }));
    const picked = new Map(); let q = 0, gPrev = 0;
    const kMax = Math.min(S.hm.N, ds.length);
    for (let k = 0; k < kMax; k++) {
      let bb = -Infinity, bu = null, bg = null;
      for (const g of G) {
        if (g.n <= 0) continue;
        for (const u of S.cs) { const b = gainOf(S, k, g.d, D, pack, u.key, picked.get(u.key) || 0, Fed); if (b != null && b > bb) { bb = b; bu = u; bg = g; } }
      }
      if (!bu) break;
      if (!(bb > 0)) { if (k > 0) q = (k - 1) + gPrev / (gPrev - bb); break; }
      picked.set(bu.key, (picked.get(bu.key) || 0) + 1); bg.n--; gPrev = bb; q = k + 1;
    }
    return Math.min(q, Math.max(0, S.hm.N - 1));
  }
  const cur = new WeakMap();   // 마을 → 그날 떠남 셈 거리(변형별)
  globalThis.__t1666 = {
    day(v, day, row, M, I) {
      const L = I.led(v, M.H);
      if (L) {
        L.idle = Math.max(0, v._idleFrac || 0) * M.N;
        let m = recs.get(v.name); if (!m) recs.set(v.name, (m = new Map()));
        m.set(day | 0, L); for (const k of m.keys()) if (k < (day | 0) - 75) m.delete(k);
      }
      const U = I.U, cN = {};
      for (const nm of ['L', 'gana', 'ganada']) { const x = L ? mkV(M, L, MODES[nm], U) : null; cN[nm] = x ? R3(x.c(M.N)) : null; }
      days.push([day | 0, v.name, M.N, R3(M.H), R3(M.c(M.N)), cN.L, cN.gana, cN.ganada, L ? R3(L.idle) : null, R3(M.cntF), R3(M.capF), L ? L.K : null]);
      if (XV.has(v.name)) { const R = v._t1452; xlog.push([day | 0, v.name, R ? R3(R.x) : null, R ? R3(R.pN) : null, R ? R3(R.pC) : null, R ? R3(R.S) : null, M.N]); }
    },
    leave(v, day, M, cands, ds, Q, packFE, I) {
      const pack = Math.max(0, Math.min(M.F / M.N, packFE)), D = I.D(), o = { pack, D, S: {} };
      const row = [day | 0, v.name, M.N, R3(Q.q)];
      for (const nm of VAR) { const S = setup(v, day, M, cands, I, nm); o.S[nm] = S; row.push(S ? R3(qOf(S, ds, D, pack, I.Fed)) : null); }
      cur.set(v, o); qs.push(row);
    },
    dep(v, p, day, dest, Q, M, k, dW, I) {
      const o = cur.get(v); if (!o) return;
      const cu = Q.cand.get(dest); if (!cu) return;
      let j = 0; for (let i = 0; i < k; i++) if (Q.order[i] === dest) j++;
      const g = {};
      for (const nm of VAR) { const S = o.S[nm]; const x = S ? gainOf(S, k, dW, o.D, o.pack, dest, j, I.Fed) : null; g[nm] = R3(x); }
      deps.push({ d: day | 0, id: pid(p), from: v.name, to: dest.name, arr: p._t1652Arr != null ? p._t1652Arr : null, over: p._t1652Over ? 1 : 0, k, dW: R3(dW), H: R3(M.H), t: R3(cu.t), rd: cu.rd != null ? cu.rd : null, g });
    },
  };
  // 장부 줄 — T1656 `__t1656Led` 그대로(H 날 평균 hv · fx · rot) + 한 해 창(T1619 `rel`)의 날마다 거둠 줄 · 길 위 짐 · rho
  const LED_FN = `
function __t1666Led(v, H) {
  const R = v && v._t1452; if (!R) return null;
  const N = (v.npcs && v.npcs.length) || 0, C = N * DAILY_FOOD_CONSUMPTION; if (!(C > 0) || !(H > 0)) return null;
  const d0 = R.d, Y = _t1437Year(d0), cv = _t1452Cv(v, d0);
  let F = R.hL < Y ? _t1419Parts(v, d0) : null;
  if (F && R.hL > 0) {
    const L = Math.min(R.hL, Y), Cal = _t1149C(), F1 = Object.assign({}, F, { P: 1, I: 0 }), g = {};
    let a = 0, gs = 0;
    for (let j = 1; j <= L; j++) { const s = Cal && typeof Cal.seasonOf === 'function' ? Cal.seasonOf(d0 - j) : 'spring'; a += R.hI[_t1452Ix(d0 - j)]; gs += (g[s] != null ? g[s] : (g[s] = _t1419FlowAt(F1, s))); }
    F = Object.assign({}, F, { P: Math.max(0, gs > 0 ? a / gs : a / L), I: 0 });
  }
  const rel = (typeof v._t1452Rel === 'number' && v._t1452Rel > d0) ? Math.min(Y, v._t1452Rel - d0) : Y;
  const KH = Math.ceil(H), K = Math.max(KH, rel), fm = v._t1452Fm, harv = new Float32Array(K), fixed = new Float32Array(K);
  let x = totalFoodEquivalent(v), k = 0, hv = 0, fx = 0, rot = 0, hsum = 0;
  for (const [s, n] of _t1419Segs(d0, K)) {
    for (let j = 0; j < n && k < K; j++) {
      k++;
      const d = d0 + k, a = (fm && fm[d] ? fm[d] : 0) + _t1452Nf(R, d, d0, Y, F, s), c = cv[d] || 0;
      harv[k - 1] = a; fixed[k - 1] = c; if (k <= rel) hsum += a;
      if (k <= KH) { const w = Math.min(1, H - (k - 1)), r = R.rho * Math.max(0, x); x = x - r + a + c - C; hv += w * a; fx += w * c; rot += w * r; }
    }
  }
  return { hv: hv / H, fx: fx / H, rot: rot / H, H, K: Math.min(rel, k), Y, rho: R.rho, harv, fixed, hsum };
}
`;
  function patch(src) {
    const cnt = (s, a) => s.split(a).length - 1;
    const rep = (a, b) => { const c = cnt(src, a); if (c !== 1) throw new Error('t1666-recount 앵커가 ' + c + '번: ' + a.slice(0, 60)); src = src.replace(a, b); };
    const I = '{ U: DAILY_FOOD_CONSUMPTION, led: __t1666Led, D: t1197DieDays, Fed: t1641Fed }';
    rep('function t1641Day(v, day, homeN, base, prod, imp) {', LED_FN + 'function t1641Day(v, day, homeN, base, prod, imp) {');
    rep('  v._t1641B = b; _t1641Stat.days++;', '  v._t1641B = b; _t1641Stat.days++;\n  try { globalThis.__t1666.day(v, day, row, M, ' + I + '); } catch (e) { globalThis.__t1666err = String(e && e.stack); }');
    rep('    out.push({ key: u, t, add: _t1652SentSince(v, u, r.d | 0), M: t1652Model(Object.assign({ H }, r)) });', '    out.push({ key: u, t, add: _t1652SentSince(v, u, r.d | 0), M: t1652Model(Object.assign({ H }, r)), rd: r.d | 0 });');
    rep('  v._t1641Q = Q.q; _t1641Stat.qSum += Q.q;', '  try { globalThis.__t1666.leave(v, day, M, cands, ds, Q, packFE, ' + I + '); } catch (e) { globalThis.__t1666err = String(e && e.stack); }\n  v._t1641Q = Q.q; _t1641Stat.qSum += Q.q;');
    rep('    _t1652SentAdd(v, dest, day);', '    try { globalThis.__t1666.dep(v, p, day, dest, Q, M, out, dW, ' + I + '); } catch (e) { globalThis.__t1666err = String(e && e.stack); }\n    _t1652SentAdd(v, dest, day);');
    return src;
  }
  const _p = Module._extensions['.js'];
  Module._extensions['.js'] = function (m, filename) {
    if (filename === EF) { const _c = m._compile; m._compile = function (src, fn) { return _c.call(this, patch(src), fn); }; }
    return _p(m, filename);
  };
  process.on('exit', () => {
    try { fs.writeFileSync(OUT, zlib.gzipSync(JSON.stringify({ cols: ['d', 'v', 'N', 'H', 'c', 'cL', 'cNa', 'cNaDa', 'idle', 'cntF', 'capF', 'K'], qcols: ['d', 'v', 'N', 'q'].concat(VAR), xcols: ['d', 'v', 'x', 'pN', 'pC', 'S', 'N'], days, deps, qs, xlog, err: globalThis.__t1666err || null }))); } catch (e) { /* 관찰 실패 무시 */ }
  });
}

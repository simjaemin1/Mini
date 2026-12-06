// T1675 계측 꼬리 — economy-sim.js 모듈 글 끝에 붙는다(내부 함수를 읽으려고) · 읽기 전용: 세계 상태에 아무것도 안 쓴다(제 WeakMap 에만)
// 판은 T1619 켬 · T1671 끔(= 기준 판). 같은 날 같은 상태에서 새 식(T1671 글자 그대로 `_t1671Base` · `_t1671Pp`) · 후보 ㉮ ㉯ 를 곁에서 셈한다.
(function () {
  const IX = _t1452Ix, DAILY = DAILY_FOOD_CONSUMPTION, WM = new WeakMap(), NG = 24, GS = 15;
  const stOf = (R) => { let s = WM.get(R); if (!s) { s = { pp: new Float64Array(_T1452_CAP), nf: new Float64Array(_T1452_CAP), nn: new Float64Array(_T1452_CAP), hx2: new Float64Array(_T1452_CAP), x2: 0, x2A: 0, x2B: 0, dxN: 0, pnNew: null, pnA: null, pnB: null, n0: 1 }; WM.set(R, s); } return s; };
  globalThis.__q1675 = function (v, R, d0, S1, N, Y, s, C) {   // 하루 예상을 세운 직후 — 새 식 · ㉮ · ㉯ 의 그날 예상(곁에서)
    const st = stOf(R); st.n0 = N;
    const cx = mk(v, R, st), fm = (v._t1452Fm && v._t1452Fm[d0]) ? v._t1452Fm[d0] : 0, rt = R.rho * Math.max(0, S1);
    const R2 = { hI: st.pp, hL: R.hL, rho: R.rho, d: R.d };
    st.pnNew = _t1671In(v, R2, _t1671Base(v, R2, d0, Y), d0, d0, Y, s, N) - C - rt;
    st.pnA = fm + N * cx.ppOf('A', N, d0, s) - C - rt; st.pnB = fm + N * cx.ppOf('B', N, d0, s) - C - rt;
  };
  globalThis.__x1675 = function (v, R, S1, g) {   // 하루 닫힘 — 새 식 예상으로 잰 뜻밖의 차 x' 를 쌓는다
    const st = stOf(R);
    if (g === 1 && st.pnNew != null && R.pC > 0) { st.x2 += ((S1 - R.S) - R.gap - st.pnNew) / R.pC; st.x2A += ((S1 - R.S) - R.gap - st.pnA) / R.pC; st.x2B += ((S1 - R.S) - R.gap - st.pnB) / R.pC; st.dxN += ((S1 - R.S) - R.gap - st.pnNew) / R.pC; }
  };
  globalThis.__h1675 = function (v, R, d, nfg) {   // 고리 칸 쓰기 — 1인 순 흐름 · 순 흐름 · 그날 사람 · x' 고리
    const st = stOf(R), ix = IX(d);
    st.nf[ix] = nfg; st.nn[ix] = st.n0; st.pp[ix] = Math.round(nfg / Math.max(1, st.n0) * 1e6) / 1e6; st.hx2[ix] = Math.round(st.x2 * 1000) / 1000;
  };
  const mk = (v, R, st) => {
    const d0 = R.d, Y = _t1437Year(d0), Cal = _t1149C(), L = Math.min(R.hL, Y);
    const seasonAt = (d) => (Cal && typeof Cal.seasonOf === 'function') ? Cal.seasonOf(d) : 'spring';
    const Fo = _t1419Parts(v, d0), F1 = Fo ? Object.assign({}, Fo, { P: 1, I: 0 }) : null, gS = {};
    const gOf = (s) => (!F1 ? 1 : (gS[s] != null ? gS[s] : (gS[s] = _t1419FlowAt(F1, s))));
    const R2 = { hI: st.pp, hL: R.hL, rho: R.rho, d: R.d };
    const Bn = _t1671Base(v, R2, d0, Y);   // 새 식 바닥(제품 글자 그대로)
    // ㉮ 첫 해 바닥 = Σ 흐름 ÷ Σ 사람-날(철 모양 곱) · ㉯ 마을 안 사람 수 ↔ 1인 흐름 기울기(가중 최소제곱 · 줄어드는 쪽만)
    const firstYr = !!(Fo && R.hL > 0 && R.hL < Y);
    let PA = 0, b = 0, Nbw = 0;
    if (Fo && L > 0) {
      let Snf = 0, Sd = 0, Sw = 0, Sn = 0, Sz = 0; const rows = [];
      for (let j = 1; j <= L; j++) {
        const dd = d0 - j, ix = IX(dd), gj = gOf(seasonAt(dd)), nn = st.nn[ix];
        Snf += st.nf[ix]; Sd += nn * gj;
        if (gj > 0 && nn > 0) { const w = nn * gj, z = st.nf[ix] / nn / gj; Sw += w; Sn += w * nn; Sz += w * z; rows.push([w, nn, z]); }
      }
      PA = Sd > 0 ? Math.max(0, Snf / Sd) : 0;
      if (rows.length >= 5 && Sw > 0) {
        Nbw = Sn / Sw; const zb = Sz / Sw; let sxx = 0, sxy = 0;
        for (const [w, nn, z] of rows) { sxx += w * (nn - Nbw) * (nn - Nbw); sxy += w * (nn - Nbw) * (z - zb); }
        b = sxx > 1e-9 ? sxy / sxx : 0;
      }
    }
    const bneg = Math.min(0, b);
    const BA = firstYr ? { d: d0, L: R.hL, F: Object.assign({}, Fo, { P: PA, I: 0 }), abs: false } : Bn;
    const ppOf = (mode, n, d, s) => {
      if (mode === 'N') return _t1671Pp(R2, Bn, d, d0, Y, s);
      if (mode === 'A') return _t1671Pp(R2, BA, d, d0, Y, s);
      // 'B'
      if (firstYr) return Math.max(0, _t1419FlowAt(Object.assign({}, Fo, { P: Math.max(0, PA + bneg * (n - Nbw)), I: 0 }), s));
      const bb = d - Y; let nnb = n;
      if (Bn.F == null) { if (bb >= d0 - R.hL && bb <= d0 - 1) nnb = st.nn[IX(bb)] || n; else if (bb === d0) nnb = st.nn[IX(d0 - 1)] || n; }
      return Math.max(0, _t1671Pp(R2, Bn, d, d0, Y, s) + bneg * gOf(s) * (n - nnb));
    };
    return { d0, Y, Cal, L, Fo, gOf, seasonAt, R2, Bn, bneg, PA, Nbw, b, firstYr, ppOf };
  };
  const r2 = (x) => Math.round(x * 100) / 100;
  globalThis.__w1675 = function (v, wantGrid) {
    const R = v && v._t1452; if (!R) return null;
    const N = (v.npcs && v.npcs.length) || 0; if (!(N > 0)) return null;
    const st = stOf(R), cx = mk(v, R, st), { d0, Y, Cal, L, Fo, gOf, seasonAt, R2, Bn, bneg, PA, Nbw, b, firstYr, ppOf } = cx;
    const C = N * DAILY, fmv = v._t1452Fm;
    const rel = (typeof v._t1452Rel === 'number' && v._t1452Rel > d0) ? Math.min(Y, v._t1452Rel - d0) : Y;
    // 문(t1619NeedFood 옛 글자)의 이력 평균 흐름 F
    const doorF = () => {
      let F = R.hL < Y ? _t1419Parts(v, d0) : null;
      if (F && R.hL > 0) { const Cal2 = _t1149C(), Fa = Object.assign({}, F, { P: 1, I: 0 }), g = {}; let a = 0, gs = 0; for (let j = 1; j <= L; j++) { const s = Cal2 && typeof Cal2.seasonOf === 'function' ? Cal2.seasonOf(d0 - j) : 'spring'; a += R.hI[IX(d0 - j)]; gs += (g[s] != null ? g[s] : (g[s] = _t1419FlowAt(Fa, s))); } F = Object.assign({}, F, { P: Math.max(0, gs > 0 ? a / gs : a / L), I: 0 }); }
      return F;
    };
    const cvv = _t1452Cv(v, d0);
    const Fahead = R.hL < Y ? _t1419Parts(v, d0) : null, Fdoor = doorF();
    const path = (mode, n, grid) => {
      const Cn = n * DAILY; let x = R.S, m180 = x, mAll = x, k = 0, cf = 0, cp = 0, cr = 0; const G = grid ? { f: [], p: [], r: [] } : null;
      for (const [s, nseg] of _t1419Segs(d0, Y)) {
        for (let j = 0; j < nseg; j++) {
          k++;
          const d = d0 + k, fm = (fmv && fmv[d]) ? fmv[d] : 0, rot = R.rho * Math.max(0, x);
          let inK, pp = 0;
          if (mode === 'O') inK = fm + _t1452Nf(R, d, d0, Y, n === N ? Fahead : Fdoor, s) * (n / N) + (cvv[d] || 0);
          else { pp = ppOf(mode, n, d, s); inK = fm + n * pp; }
          x = x - rot + inK - Cn; cf += fm; cp += pp; cr += rot;
          if (k <= rel) { if (x < mAll) mAll = x; if (k <= 180 && x < m180) m180 = x; }
          if (G && k % GS === 0 && k / GS <= NG) { G.f.push(r2(cf)); G.p.push(r2(cp)); G.r.push(r2(cr)); }
        }
      }
      return { m180, mAll, G };
    };
    const grid = !!wantGrid;
    const o0 = path('O', N, false), o1 = path('O', N + 1, false);
    const n0 = path('N', N, grid), n1 = path('N', N + 1, false);
    const a0 = path('A', N, grid), a1 = path('A', N + 1, false);
    const b0 = path('B', N, grid), b1 = path('B', N + 1, false);
    // 옛 식 앞날 장부(제품 함수)와 맞는가 — 읽기만(R.out 을 되돌린다)
    let chk = null; try { const sv = R.out; R.out = null; const A = t1452Ahead(v, d0); R.out = sv; chk = A ? A.minW * (N * DAILY) - o0.mAll : null; } catch (e) { chk = null; }
    // x' 의 여유분(새 식 예상으로 쌓은 뜻밖의 차 고리)
    let pk = -Infinity, dd2 = 0; for (let d = d0 - L; d <= d0 - 1; d++) { const h = st.hx2[IX(d)]; if (h > pk) pk = h; else if (pk - h > dd2) dd2 = pk - h; }
    const w = L / Y, buf2 = w * dd2 + (1 - w) * (_t1437Dr || 0);
    const out = { w: [r2(o0.m180), r2(o0.mAll), r2(o1.mAll), r2(n0.m180), r2(n0.mAll), r2(n1.mAll), r2(a0.m180), r2(a0.mAll), r2(a1.mAll), r2(b0.m180), r2(b0.mAll), r2(b1.mAll), r2(buf2), Math.round(st.x2 * 1000) / 1000, r2(gOf(seasonAt(d0))), Math.round(b / DAILY * 10000) / 10000, r2(Nbw), r2(PA / DAILY), chk == null ? null : r2(chk), r2(R.hL), r2(dd2), Math.round(st.x2A * 1000) / 1000, Math.round(st.x2B * 1000) / 1000], g: null };
    if (grid) out.g = [n0.G.f, n0.G.p, a0.G.p, b0.G.p, n0.G.r];
    return out;
  };
})();

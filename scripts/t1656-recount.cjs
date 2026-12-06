// (@regress 없음 — 계측 훅 · 러너 밖 · T1656 할 일 1 · 판정 0 · 제품 무접촉)
// === scripts/t1656-recount.cjs — T1652 라이브 판(켬)을 같은 세계로 다시 돌리며 떠남 · 닿음마다 "앞날 장부로 다시 센 몫"을 곁에 적는다 — 읽기만 ===
//   쓰는 법: `T1452_SHADOW=1`(장부만 곁에서 꾸린다 · 읽는 자리 0 — 세계 = 끈 판) + `scripts/t1652-run.sh` 판틀에 `--require` 로 싣는다(`scripts/t1656-recount.sh`).
//   존 아이가 `sim/economy-sim.js` 를 읽는 순간 메모리 안 글자에 호출을 끼운다(앵커가 글자 그대로 한 번씩 없으면 던진다 · 디스크 0 글자).
//     ① t1641Day 의 출생 줄 뒤 — 마을 × 날: 그날 줄(T1652 몫 c(N)) · 장부 몫(거둠 줄 · 길 위 짐 · 썩음 · 날당) · 장부 몫 c(N)
//     ② t1641Cands — 들은 줄의 날(rd)을 후보에 적는다(셈에 안 들어간다)
//     ③ t1641Leave 걸음마다 — 그 사람 · 집 · 받는 곳 · 들은 몫 · T1652 득 · 장부 득(들은 날의 받는 곳 장부 · 오늘 받는 곳 장부)
//     ④ t1652Arrived — 닿은 날 몫(T1652 식) · 장부 몫
//   장부 몫 c_L(n) = (오늘 곳간 − 짐 + 지평 안 들어올 것(거둠 줄 × W(n)/W(N) + 길 위 짐) − 썩을 것) ÷ (n × H) — 지시 T1656 가 그대로(아래 `ledM`).
//   T1656_OUT=<파일.json.gz>
'use strict';
const OUT = process.env.T1656_OUT;
if (OUT && /zone\.js$/.test(process.argv[1] || '')) {
  const path = require('path'), fs = require('fs'), zlib = require('zlib'), Module = require('module');
  const ROOT = process.cwd(), EF = path.join(ROOT, 'sim', 'economy-sim.js');
  const R3 = (x) => (x == null || !isFinite(x)) ? null : Math.round(x * 1000) / 1000;
  const ids = new WeakMap(); let seq = 0;
  const pid = (p) => { let i = ids.get(p); if (i == null) { i = ++seq; ids.set(p, i); } return i; };
  const led = new Map();   // 마을 이름 → Map(날 → { hv, fx, rot, H })
  const days = [], deps = [], arrs = [];
  const _c01 = (x) => x > 0 ? (x < 1 ? x : 1) : 0;
  // 장부 몫 모형 — T1652 모형(M: N · F · H · cntF · capF · free · beds · bR · cB 를 그대로)에 먹을 것 조각만 장부로
  function ledM(M, L, U) {
    if (!L) return null;
    const hv = Math.max(0, L.hv) / U, fx = Math.max(0, L.fx) / U, rot = Math.max(0, L.rot) / U, N = M.N, H = M.H, cntF = M.cntF, free = M.free;
    const W = (n) => n <= N ? Math.min(cntF, Math.max(0, n)) : cntF + Math.min(n - N, free);
    const Hv = (n) => cntF > 0 ? hv * W(n) / cntF : hv;
    const Rf = (n, dF) => Math.max(0, Math.max(0, M.F - (dF || 0)) / H + fx + Hv(n) - rot);
    const cF = (n, dF) => n <= 0 ? 1 : Math.min(1, Rf(n, dF) / n);
    const c = (n, dF) => n <= 0 ? 1 : Math.min(cF(n, dF), M.cB(n));
    return { N, H, F: M.F, cF, cB: M.cB, c, Rf };
  }
  const ledAt = (name, d) => { const m = led.get(name); if (!m) return null; for (let x = d; x >= d - 70; x--) if (m.has(x)) return m.get(x); return null; };
  globalThis.__t1656 = {
    day(v, day, row, M, b, I) {
      const L = I.led(v, M.H);
      let m = led.get(v.name); if (!m) led.set(v.name, (m = new Map()));
      if (L) { m.set(day | 0, L); for (const k of m.keys()) if (k < (day | 0) - 75) m.delete(k); }
      const U = I.U, ML = ledM(M, L, U);
      days.push([day | 0, v.name, M.N, R3(M.H), R3(M.F), R3(M.P), R3(M.Imp), R3(M.c(M.N)), L ? R3(L.hv / U) : null, L ? R3(L.fx / U) : null, L ? R3(L.rot / U) : null, ML ? R3(ML.c(M.N)) : null, R3(b), R3(M.cntF), R3(M.capF), M.beds === Infinity ? null : R3(M.beds)]);
    },
    dep(v, p, day, dest, Q, M, k, dW, I) {
      const U = I.U, D = I.D(), H = M.H, pack = Math.max(0, Math.min(M.F / M.N, I.packFE(v)));
      const cu = Q.cand.get(dest); if (!cu) return;
      let j = 0; for (let i = 0; i < k; i++) if (Q.order[i] === dest) j++;   // 그 받는 곳에 앞서 고른 몫(t1652Q 의 picked)
      const n = cu.M.N + (cu.add || 0) + j + 1;
      const mc = I.Fed(H, dW, D, M.c(M.N - k, k * pack)), mb = I.MB(H, dW, D, cu.t, pack, cu.M.cF(n), cu.M.cB(n));
      const Lh = ledAt(v.name, day | 0), MLh = ledM(M, Lh, U);
      const Lu = ledAt(dest.name, cu.rd != null ? cu.rd : (day | 0)), MLu = ledM(cu.M, Lu, U);
      const Lu2 = ledAt(dest.name, day | 0), MLu2 = ledM(cu.M, Lu2, U);
      const mcL = MLh ? I.Fed(H, dW, D, MLh.c(M.N - k, k * pack)) : null;
      const mbL = MLu ? I.MB(H, dW, D, cu.t, pack, MLu.cF(n), MLu.cB(n)) : null;
      const mbL2 = MLu2 ? I.MB(H, dW, D, cu.t, pack, MLu2.cF(n), MLu2.cB(n)) : null;
      deps.push({ d: day | 0, id: pid(p), from: v.name, to: dest.name, arr: p._t1652Arr != null ? p._t1652Arr : null, over: p._t1652Over ? 1 : 0, k, dW: R3(dW), H: R3(H), t: R3(cu.t), rd: cu.rd,
        exp: R3(Math.min(cu.M.cF(n), cu.M.cB(n))), cH: R3(M.c(M.N - k, k * pack)), g: R3(mb - mc),
        cHL: MLh ? R3(MLh.c(M.N - k, k * pack)) : null, cUL: MLu ? R3(Math.min(MLu.cF(n), MLu.cB(n))) : null, gL: mbL != null && mcL != null ? R3(mbL - mcL) : null,
        cUL2: MLu2 ? R3(Math.min(MLu2.cF(n), MLu2.cB(n))) : null, gL2: mbL2 != null && mcL != null ? R3(mbL2 - mcL) : null, q: R3(Q.q) });
    },
    arr(p, u, day, I) {
      const r = u && I.row(u); if (!r) { arrs.push({ d: day | 0, id: pid(p), to: u && u.name, exp: null }); return; }
      const M = I.model(Object.assign({ H: I.H(day, u) }, r)), n = u.npcs.length + 1, ML = ledM(M, ledAt(u.name, day | 0), I.U);
      arrs.push({ d: day | 0, id: pid(p), to: u.name, exp: p._t1652Exp != null ? R3(p._t1652Exp) : null, cA: R3(Math.min(M.cF(n), M.cB(n))), cAL: ML ? R3(Math.min(ML.cF(n), ML.cB(n))) : null });
    },
  };
  // 장부 들어올 것 · 썩을 것(지평 H · 오늘 곳간에서 N 이 먹으며) — 출생 문 T1619 의 흐름(이력 날 = 실제 든 것 × 철 모양)과 같은 장부 줄
  const LED_FN = `
function __t1656Led(v, H) {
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
  const K = Math.ceil(H), fm = v._t1452Fm;
  let x = totalFoodEquivalent(v), k = 0, hv = 0, fx = 0, rot = 0;
  for (const [s, n] of _t1419Segs(d0, K)) {
    for (let j = 0; j < n && k < K; j++) {
      k++;
      const w = Math.min(1, H - (k - 1)), d = d0 + k, a = (fm && fm[d] ? fm[d] : 0) + _t1452Nf(R, d, d0, Y, F, s), c = cv[d] || 0, r = R.rho * Math.max(0, x);
      x = x - r + a + c - C; hv += w * a; fx += w * c; rot += w * r;
    }
  }
  return { hv: hv / H, fx: fx / H, rot: rot / H, H };
}
`;
  function patch(src) {
    const cnt = (s, a) => s.split(a).length - 1;
    const rep = (a, b) => { const c = cnt(src, a); if (c !== 1) throw new Error('t1656-recount 앵커가 ' + c + '번: ' + a.slice(0, 60)); src = src.replace(a, b); };
    const I = '{ U: DAILY_FOOD_CONSUMPTION, led: __t1656Led, D: t1197DieDays, Fed: t1641Fed, MB: t1641MB, packFE: (v) => ((v._world && v._world.t1641PackFE > 0) ? v._world.t1641PackFE : T1641_PACK_FE), row: _t1641Row, model: t1652Model, H: t1297NeedDays }';
    rep('function t1641Day(v, day, homeN, base, prod, imp) {', LED_FN + 'function t1641Day(v, day, homeN, base, prod, imp) {');
    rep('  v._t1641B = b; _t1641Stat.days++;', '  v._t1641B = b; _t1641Stat.days++;\n  try { globalThis.__t1656.day(v, day, row, M, b, ' + I + '); } catch (e) { globalThis.__t1656err = String(e && e.stack); }');
    rep('    out.push({ key: u, t, add: _t1652SentSince(v, u, r.d | 0), M: t1652Model(Object.assign({ H }, r)) });', '    out.push({ key: u, t, add: _t1652SentSince(v, u, r.d | 0), M: t1652Model(Object.assign({ H }, r)), rd: r.d | 0 });');
    rep('    _t1652SentAdd(v, dest, day);', '    try { globalThis.__t1656.dep(v, p, day, dest, Q, M, out, dW, ' + I + '); } catch (e) { globalThis.__t1656err = String(e && e.stack); }\n    _t1652SentAdd(v, dest, day);');
    rep('function t1652Arrived(p, u, day) {', 'function t1652Arrived(p, u, day) {\n  try { globalThis.__t1656.arr(p, u, day, ' + I + '); } catch (e) { globalThis.__t1656err = String(e && e.stack); }');
    return src;
  }
  const _p = Module._extensions['.js'];
  Module._extensions['.js'] = function (m, filename) {
    if (filename === EF) { const _c = m._compile; m._compile = function (src, fn) { return _c.call(this, patch(src), fn); }; }
    return _p(m, filename);
  };
  process.on('exit', () => {
    try { fs.writeFileSync(OUT, zlib.gzipSync(JSON.stringify({ cols: ['d', 'v', 'N', 'H', 'F', 'P', 'Imp', 'c', 'hv', 'fx', 'rot', 'cL', 'b', 'cntF', 'capF', 'beds'], days, deps, arrs, err: globalThis.__t1656err || null }))); } catch (e) { /* 관찰 실패 무시 */ }
  });
}

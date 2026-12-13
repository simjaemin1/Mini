'use strict';
// T2196 재기(제품 0): 뜬 세계(w.db)에서 몸 전부 × 반경 × withOld 로 색인 길 ↔ 종전 훑기 같음 · 몸 전부 `_t2128Env` 바이트 같음 · 밖 몸 전부 한 바퀴 ms(색인 ↔ 훑기)
const fs = require('fs'); const OUT = process.env.T2196R_OUT; if (!OUT || !/zone\.js$/.test(String(process.argv[1] || ''))) return;
const find = (re) => { for (const k of Object.keys(require.cache)) if (re.test(k)) return require.cache[k].exports; return null; };
const now = () => Number(process.hrtime.bigint()) / 1e6; let done = false, n = 0;
const t = setInterval(() => { if (done) return;
  const Vv = find(/[\\/]server[\\/]villages\.js$/), Zm = find(/[\\/]server[\\/]zone\.js$/); if (!Vv || !Vv.__t1551 || !Zm || !Zm.__t2196Bind) return;
  const st = Vv.__t1551.st(); if (!st.ready || !st.world || st.tickJobs || st._t731) return; if (++n < 200) return; done = true; clearInterval(t);
  const H = Zm.__t2196Bind(), o = {};
  try {
    const L = H._facilities(); o.fac = L.length; o.hearths = L.filter((b) => b.hearth).length; o.old = L.filter((b) => b._t2113Old).length;
    const P = [...H.players.values()].filter((p) => p.isNpc); o.npcs = P.length;
    let q = 0, bad = 0, hit = 0;
    for (const p of P) for (const r of [100, 200, 256, 512, 1200]) for (const wo of [false, true]) { q++; const a = H._bldNear(p.x, p.y, r, wo), b = H._bldNearScan(H._facilities(), p.x, p.y, r, wo); hit += b.length; if (a.length !== b.length || a.some((e, i) => e !== b[i])) bad++; }
    o.near = { q, bad, hit };
    const T = Date.now(); let eb = 0; for (const p of P) { H.setScan(false); const a = JSON.stringify(H._t2128Env(p, T)); H.setScan(true); const b = JSON.stringify(H._t2128Env(p, T)); H.setScan(false); if (a !== b) eb++; } o.env = { n: P.length, bad: eb };
    const lap = (scan) => { H.setScan(scan); const r = []; for (let k = 0; k < 3; k++) { const t0 = now(); for (const p of P) H._t2128Env(p, T); r.push(+(now() - t0).toFixed(1)); } H.setScan(false); return r; };
    o.lapScan = lap(true); o.lapIdx = lap(false); o.stat = Object.assign({}, H._t2196Stat);
  } catch (e) { o.err = String(e && e.stack || e).slice(0, 900); }
  fs.writeFileSync(OUT, JSON.stringify(o, null, 1)); process.exit(0);
}, 50);

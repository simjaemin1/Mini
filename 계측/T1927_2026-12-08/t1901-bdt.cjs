'use strict';
// T1901 도적 관찰기(읽기만 · 제품 0): 존 아이에서 Bandits.dayTick 을 감싸 날마다 단 · 도적 셈 · 마을 교역 셈 합을 한 줄씩,
//   world.banditMeet 를 감싸 만남마다 호위 · 구간 · 그 마을 tradeStats 앞값(다음 날 줄에서 뒷값과 맞댐)을 적는다. → <T577_OUT>.t1901.jsonl
const fs = require('fs');
if (!process.env.T577_OUT || !/zone\.js$/.test(String(process.argv[1] || ''))) return;
const OUT = process.env.T577_OUT + '.t1901.jsonl';
const find = (re) => { for (const k of Object.keys(require.cache)) if (re.test(k)) return require.cache[k].exports; return null; };
let wrapped = false, meets = [];
const r1 = (x) => Math.round(x * 10) / 10;
const t = setInterval(() => {
  if (wrapped) { clearInterval(t); return; }
  const B = find(/[\\/]server[\\/]bandits\.js$/), V = find(/[\\/]server[\\/]villages\.js$/);
  if (!B || !V || typeof B.dayTick !== 'function' || !V.__t1551) return;
  const dt0 = B.dayTick;
  B.dayTick = function () {
    try {
      const st = V.__t1551.st(); const W = st && st.world;
      if (W) {
        if (typeof W.banditMeet === 'function' && !W.banditMeet._t1901) {
          const m0 = W.banditMeet; const m1 = function (c, day) { const g = m0.apply(this, arguments);
            if (g) { const ts = (c.from && c.from.tradeStats) || {}; meets.push({ d: day, cid: c.id, esc: c.escort | 0, leg: c.state, from: c.from && c.from.name, gid: g.id, gn: g.n, k0: ts.tradersKilled || 0, r0: ts.caravansRaided || 0, rep0: ts.banditsRepelled || 0, _v: c.from }); }
            return g; };
          m1._t1901 = 1; W.banditMeet = m1;
        }
        const vs = W.villages || []; let killed = 0, raided = 0, lost = 0, rep = 0, arr = 0;
        for (const v of vs) { const s = v.tradeStats || {}; killed += s.tradersKilled || 0; raided += s.caravansRaided || 0; lost += s.cargoLost || 0; rep += s.banditsRepelled || 0; arr += s.caravansSent || 0; }
        const M = meets.map((x) => { const s = (x._v && x._v.tradeStats) || {}; return { d: x.d, cid: x.cid, esc: x.esc, leg: x.leg, from: x.from, gid: x.gid, gn: x.gn, dk: (s.tradersKilled || 0) - x.k0, dr: (s.caravansRaided || 0) - x.r0, drep: (s.banditsRepelled || 0) - x.rep0 }; }); meets = [];
        const gangs = (B.gangs ? B.gangs() : []).map((g) => { let dmin = Infinity; for (const v of vs) { if (v.ccx == null || !g.camp) continue; const dd = Math.hypot(v.ccx - g.camp.cx, v.ccy - g.camp.cy); if (dd < dmin) dmin = dd; } return { id: g.id, n: g.n, food: r1(g.food || 0), born: g.born, lootN: g.lootN || 0, home: g.home, camp: g.camp ? [g.camp.cx, g.camp.cy] : null, dv: isFinite(dmin) ? Math.round(dmin) : null }; });
        const S = Object.assign({}, B.stats ? B.stats() : {}); delete S.log;
        const pick = {}; for (const k of ['gangs', 'members', 'peak', 'conv', 'exo', 'loot', 'lootAmt', 'starve', 'disband', 'dens', 'denOcc', 'denForm', 'denClear', 'sup', 'supDead']) pick[k] = S[k];
        if (S.t1404) pick.t1404 = S.t1404; if (S.t1460) pick.t1460 = S.t1460; if (S.t1469) pick.t1469 = S.t1469;
        fs.appendFileSync(OUT, JSON.stringify({ day: W.day, gangs, st: pick, tr: { killed, raided, lost: r1(lost), rep, arr }, meets: M }) + '\n');
        if (globalThis.__t1927Day) globalThis.__t1927Day(W);   // [T1927]
      }
    } catch (e) { try { fs.appendFileSync(OUT, JSON.stringify({ err: String(e).slice(0, 300) }) + '\n'); } catch (_) {} }
    return dt0.apply(this, arguments);
  };
  wrapped = true;
}, 5);
t.unref && t.unref();
require('/home/user/bg/계측/T1927_2026-12-08/t1913-trader.cjs');   // [T1913] 행상 빠짐 갈래
// [T1927] 호위 분포(날 60 · 200 · 400 · 그리고 20날마다) · 교역 먹을 것(foodImported 늘음 합 · 창 되돌림은 되돌린 뒤 값을 더함) — 도적 하루 감싼 줄이 부른다
{
  const fs2 = require('fs'); const OUT2 = process.env.T577_OUT + '.t1927d.jsonl';
  let fi = 0; const prev = new Map();
  globalThis.__t1927Day = (W) => { try {
    for (const v of W.villages || []) { const x = (v.tradeStats && v.tradeStats.foodImported) || 0, p = prev.has(v) ? prev.get(v) : x; fi += x >= p ? x - p : x; prev.set(v, x); }
    if (W.day % 20 === 0 || W.day === 60) {
      const h = {}; let n = 0; for (const c of W.caravans || []) { if (c._done) continue; const e = c.escort | 0; h[e] = (h[e] || 0) + 1; n++; }
      fs2.appendFileSync(OUT2, JSON.stringify({ day: W.day, esc: h, n, fi: Math.round(fi) }) + '\n');
    } } catch (e) { try { fs2.appendFileSync(OUT2, JSON.stringify({ err: String(e).slice(0, 200) }) + '\n'); } catch (_) {} } };
}

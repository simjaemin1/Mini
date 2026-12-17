'use strict';
// T1975 관찰기(읽기만) — t1948-obs 뒤. 날마다 T1975_V(기본 광산1)의 둘레 20 마을 쌍마다: 길 위험(`_legRiskV2` 기대 손실 · 호위 수) · 길목 단(banditGang 머릿수) ·
//   그 마을 _banditRisk · 전사 · 목책 · 토벌 대기(_bdtSupCd) · 곳간 먹을 것 · 단들 자리 · 먹이 · _sup → <T577_OUT>.t1975.jsonl
const fs = require('fs');
if (!process.env.T577_OUT || !/zone\.js$/.test(String(process.argv[1] || ''))) return;
const OUT = process.env.T577_OUT + '.t1975.jsonl', VN = process.env.T1975_V || '광산1';
const find = (re) => { for (const k of Object.keys(require.cache)) if (re.test(k)) return require.cache[k].exports; return null; };
const r3 = (x) => Math.round(x * 1000) / 1000;
const prev = globalThis.__t1927Day;
globalThis.__t1927Day = (W) => {
  try {
    const v = (W.villages || []).find((x) => x.name === VN);
    if (v && globalThis.__t1975Leg) {
      const near = (v._near20 || []).slice(0, 20); const P = {};
      for (const b of near) {
        const d = globalThis.__t1975Dist(v, b);
        const r = globalThis.__t1975Leg(W, { v }, { v: b }, d); const g = W.banditGang ? W.banditGang(v, b) : null;
        const e = globalThis.__t1975Esc ? globalThis.__t1975Esc(W, { v }, { v: b }, 100) : null;
        P[b.name] = [r3(r.expectedLossRatio), g ? g.n : 0, g ? g.id : null, e, Math.round(d)];
      }
      const B = find(/[\\/]server[\\/]bandits\.js$/);
      const gangs = B && B.gangs ? B.gangs().map((g) => [g.id, g.n, Math.round(g.food || 0), g.camp ? [Math.round(g.camp.cx), Math.round(g.camp.cy)] : null, g._sup ? 1 : 0, g.home || null]) : [];
      const st = v.storage || {};
      fs.appendFileSync(OUT, JSON.stringify({ day: W.day, risk: r3(v._banditRisk || 0), war: (v.counts && v.counts.warrior) || 0, pal: r3(v._palisade || 0), supCd: v._bdtSupCd || 0, food: Math.round(['food', 'fish', 'meat', 'cooked_food'].reduce((s, k) => s + (+st[k] || 0), 0)), weapon: Math.round(st.weapon || 0), xy: [v.ccx, v.ccy], P, gangs }) + '\n');
    }
  } catch (e) { try { fs.appendFileSync(OUT, JSON.stringify({ err: String(e).slice(0, 300) }) + '\n'); } catch (_) {} }
  if (prev) return prev(W);
};

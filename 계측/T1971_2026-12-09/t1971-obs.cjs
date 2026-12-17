'use strict';
// T1971 관찰기(읽기만 · 제품 0) — t1948-obs.cjs 뒤에 싣는다. 날 T1971_D0 ~ T1971_D1 동안:
//   ① world.tradeLog 새 줄(도착지에서 선 교역 하나 = 캐러밴 하나: 날 · 출발 · 도착 · 판 짐 · 사 간 짐 · 털림) — 모든 마을
//   ② 집에 닿은 짐(캐러밴 하나마다 · `_homeDepositV2` · t1948-hook 의 __t1948Home 을 감쌈): 날 · id · 출발 · 상대 · 품목 · 양 · 칸 · 버림
//   ③ 마을마다 그날 곳간 먹을 것 · 사람 · 먹을 것 하루 몫 기준(SUBSISTENCE food × N)
//   → <T577_OUT>.t1971.jsonl
const fs = require('fs');
if (!process.env.T577_OUT || !/zone\.js$/.test(String(process.argv[1] || ''))) return;
const OUT = process.env.T577_OUT + '.t1971.jsonl';
const D0 = +(process.env.T1971_D0 || 90), D1 = +(process.env.T1971_D1 || 165);
const seen = new WeakSet(); let today = 0; let homes = [];
const r1 = (x) => Math.round(x * 10) / 10;
const h0 = globalThis.__t1948Home;
globalThis.__t1948Home = (c, res, received, slot, unsold) => {
  try { if (today >= D0 && today <= D1) homes.push([c.id, c.from && c.from.name, c.to && c.to.name, res, r1(+received || 0), slot, (c._abandoned || unsold) ? 1 : 0]); } catch (_) {}
  if (h0) return h0(c, res, received, slot, unsold);
};
const prev = globalThis.__t1927Day;
const FOOD = ['food', 'fish', 'meat', 'cooked_food'];
globalThis.__t1927Day = (W) => {
  try {
    today = W.day | 0;
    const rows = [];
    for (const r of W.tradeLog || []) { if (seen.has(r)) continue; seen.add(r); if (today >= D0 && today <= D1 + 1) rows.push([r.day, r.from, r.to, r.sent && r.sent.res, r.sent && r.sent.amt, r.sent2 ? r.sent2.res : null, r.sent2 ? r.sent2.amt : 0, r.bought && r.bought.res, r.bought && r.bought.amt, r.raided ? 1 : 0]); }
    if (today >= D0 && today <= D1 + 1) {
      const V = {}; for (const v of W.villages || []) { const st = v.storage || {}; V[v.name] = [v.npcs ? v.npcs.length : 0, r1(FOOD.reduce((s, k) => s + (+st[k] || 0), 0)), r1(v.surplusEMA ? v.surplusEMA.food || 0 : 0)]; }
      fs.appendFileSync(OUT, JSON.stringify({ day: today, trade: rows, homes, V }) + '\n');
    }
    homes = [];
  } catch (e) { try { fs.appendFileSync(OUT, JSON.stringify({ err: String(e).slice(0, 300) }) + '\n'); } catch (_) {} }
  if (prev) return prev(W);
};

// (@regress 없음 · T2184 · 값 무변) 존이 뜬 뒤 51 마을 앵커에서 거래소 견적(한 개 · 열 개 → 곡식)과 마을 값 · 곳간 · 일꾼 몫을 한 번 적는다. 읽기만.
'use strict';
const fs = require('fs'), path = require('path');
const OUT = process.env.T2184_OUT; if (!OUT) return;
const ITEMS = (process.env.T2184_ITEMS || 'stone,wood,herb,ore_copper,ore_tin,ore_gold,ore_silver,ore_lead,ore_obsidian,fruit,fish').split(',');
let done = false;
const iv = setInterval(() => {
  if (done) return;
  let V; try { V = require(path.join(__dirname, '../../server/villages.js')); } catch (e) { return; }
  let st; try { st = V.__t740(); } catch (e) { return; }
  if (!st || !st.ledger || !st.villages || st.villages.length < 51 || !st.econV2) return;
  done = true; clearInterval(iv);
  const Ev = require(path.join(__dirname, '../../server/events.js'));
  const rows = [];
  for (const vil of st.villages) {
    const x = vil.ccx * 32 + 16, y = vil.ccy * 32 + 16, v = vil.econ || {};
    const pc = v._priceCache || {}; let fresh = {}; try { fresh = Ev.pricesFresh(st.econV2, v) || {}; } catch (e) { fresh = { err: String(e.message) }; }
    const q = {};
    for (const it of ITEMS) for (const n of [1, 10]) { let r; try { r = V.villageTradeQuote(vil.dbId, x, y, it, 'food', n, undefined, {}); } catch (e) { r = { err: 'throw ' + e.message }; } q[it + ':' + n] = r ? { take: r.take, err: r.err || null, why: r.why || null } : null; }
    const board = []; try { for (const r of (st.ledger.board(vil.dbId) || [])) board.push({ item: r.item, qty: r.qty, filled: r.filled, rewItem: r.rewItem, rewQty: r.rewQty, day: r.day }); } catch (e) {}
    const E2 = require(path.join(__dirname, '../../sim/economy-sim-v2.js')); const T = {};
    try { const ctx = E2._targetCtxV2(v); for (const it of ['food', ...ITEMS]) { try { const t = E2._targetV2(v, it, ctx); T[it] = t ? { base: t.base, target: t.target, sEff: t.sEff, e: t.e, maxAdj: t.maxAdj, adj: Math.pow(t.target / t.sEff, t.e) } : null; } catch (e) { T[it] = { err: e.message }; } } } catch (e) { T.err = e.message; }
    rows.push({ T, vid: vil.dbId, name: vil.name, pc: Object.fromEntries(['food', ...ITEMS].map((k) => [k, pc[k]])), fresh: Object.fromEntries(['food', ...ITEMS].map((k) => [k, fresh[k]])),
      sto: Object.fromEntries(['food', ...ITEMS].map((k) => [k, (v.storage || {})[k]])), cons: Object.fromEntries(ITEMS.map((k) => [k, (v._consEMA || {})[k]])),
      prod: v.dailyProductionBuf || {}, counts: v.counts || {}, forage: v._forageOutLast, ore: v._oreOutLast, woodOut: v._woodOutLast, npcs: (v.npcs || []).length, q, board });
  }
  fs.writeFileSync(OUT, JSON.stringify({ day: st.world && st.world.day, at: Date.now(), rows }));
  console.log('[T2184] 견적 적음', rows.length);
}, 5000);
iv.unref && iv.unref();

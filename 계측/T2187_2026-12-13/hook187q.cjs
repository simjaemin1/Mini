// (@regress 없음 · T2187 덧 · 값 무변) 넷 켬 날 100 존이 뜬 뒤 먹을 것 갈래 열린 부탁 전부를 적는다 — 줄마다
//   낱개로 채울 때 받는 삯(곡식 낱개) ↔ 같은 낱개를 거래소에 팔 때 받는 곡식 · 단위로 셀 때 들 낱개(맞춤 ㉮ 양을 낱개로 걺 · ㉯ 내기를 단위로 셈). 읽기만.
'use strict';
const fs = require('fs'), path = require('path');
const OUT = process.env.T2187_OUT; if (!OUT) return;
const FOODG = new Set(['herb', 'fruit', 'meat', 'fish', 'food', 'cooked_food', 'vegetable', 'mushroom', 'smoked_meat', 'dried_fish']);
let done = false;
const iv = setInterval(() => {
  if (done) return;
  let V; try { V = require(path.join(__dirname, '../../server/villages.js')); } catch (e) { return; }
  let st; try { st = V.__t740(); } catch (e) { return; }
  if (!st || !st.ledger || !st.villages || st.villages.length < 51 || !st.econV2) return;
  done = true; clearInterval(iv);
  const Ev = require(path.join(__dirname, '../../server/events.js')), K = require(path.join(__dirname, '../../server/kcal.js'));
  const D = Ev.buildDeliverable(V.playerVillageDepositMap());
  const rows = [];
  for (const vil of st.villages) {
    const x = vil.ccx * 32 + 16, y = vil.ccy * 32 + 16;
    let board = []; try { board = st.ledger.board(vil.dbId) || []; } catch (e) {}
    for (const r of board) {
      if (!FOODG.has(r.item)) continue;
      const bag = D.items.get(r.item) || r.item;
      const upi = K.econUnitsOf(bag, 1) || 0;   // 가방 한 개 = 몇 단위
      const need = Math.max(0, r.qty - (r.filled || 0));
      const nItemsUnits = upi > 0 ? Math.ceil(need / upi - 1e-9) : null;   // 단위로 셀 때 들 낱개
      const q = (n) => { try { const o = V.villageTradeQuote(vil.dbId, x, y, r.item, 'food', n, undefined, {}); return o ? { take: o.take, why: o.why || o.err || null } : null; } catch (e) { return { err: e.message }; } };
      rows.push({ vid: vil.dbId, name: vil.name, item: r.item, bag, qty: r.qty, filled: r.filled || 0, rewItem: r.rewItem, rewQty: r.rewQty, day: r.day, upi,
        nItemsNow: need, nItemsUnits, sellNow: q(need), sellUnits: nItemsUnits && nItemsUnits <= 5000 ? q(nItemsUnits) : null,
        rewN: (() => { try { return require(path.join(__dirname, '../../server/item-counts.js')).got(r.rewQty, D.items.get(r.rewItem) || r.rewItem, K); } catch (e) { return null; } })() });
    }
  }
  fs.writeFileSync(OUT, JSON.stringify({ day: st.world && st.world.day, at: Date.now(), rows }));
  console.log('[T2187] 먹을 것 부탁', rows.length);
}, 5000);
iv.unref && iv.unref();

// (@regress 없음 · T2197 덧 · 값 무변) T2184 견적 훅의 바로잡음 — 견적에 플레이어와 같은 단위 함수(`zone._unitsOfFor` 꼴 · 갓 딴 것 = 신선도 1)를 넘긴다.
//   51 마을: 한 개 · 열 개 견적(바로잡음 · 옛 꼴 둘 다) / 세 마을(T2197_VILS): 한 시간 양(T2060) 견적 + 열린 게시판 줄. 읽기만.
'use strict';
const fs = require('fs'), path = require('path');
const OUT = process.env.T2197_OUT; if (!OUT) return;
const ITEMS = (process.env.T2197_ITEMS || 'stone,wood,herb,fruit,fish,meat_game').split(',');
const HOUR = Object.fromEntries((process.env.T2197_HOUR || 'stone:300,wood:540,herb:12,fruit:72,fish:220,meat_game:6').split(',').map((s) => { const [a, b] = s.split(':'); return [a, +b]; }));
const VILS = (process.env.T2197_VILS || '농촌1,어촌2,임업1').split(',');
let done = false;
const iv = setInterval(() => {
  if (done) return;
  let V; try { V = require(path.join(__dirname, '../../server/villages.js')); } catch (e) { return; }
  let st; try { st = V.__t740(); } catch (e) { return; }
  if (!st || !st.ledger || !st.villages || st.villages.length < 51 || !st.econV2) return;
  done = true; clearInterval(iv);
  const W = require(path.join(__dirname, '../../server/weights.js')), K = require(path.join(__dirname, '../../server/kcal.js'));
  const uo = V.t2081Wrap((item, n) => { const std = W.kgOfOrDefault(item); const kg = std * n; const b = K.econUnitsOf(item, n, kg); return b > 0 ? b : (std > 0 ? +(kg / std).toFixed(4) : n); });
  const per = Object.fromEntries(ITEMS.map((it) => [it, { unitsPerItem: uo(it, 1), kgStd: W.kgOfOrDefault(it), itemsPerUnit: uo(it, 1) > 0 ? 1 / uo(it, 1) : null }]));
  const qq = (vil, it, n, f) => { const x = vil.ccx * 32 + 16, y = vil.ccy * 32 + 16; let r; try { r = V.villageTradeQuote(vil.dbId, x, y, it, 'food', n, f, {}); } catch (e) { r = { err: 'throw ' + e.message }; } return r ? { take: r.take, err: r.err || null, capped: r.capped || null } : null; };
  const rows = [];
  for (const vil of st.villages) {
    const q = {}, q0 = {};
    for (const it of ITEMS) for (const n of [1, 10]) { q[it + ':' + n] = qq(vil, it, n, uo); q0[it + ':' + n] = qq(vil, it, n, undefined); }
    const row = { vid: vil.dbId, name: vil.name, q, q0, sto: { food: (vil.econ.storage || {}).food } };
    if (VILS.includes(vil.name)) {
      row.hour = {}; for (const it of ITEMS) row.hour[it] = { n: HOUR[it], fixed: qq(vil, it, HOUR[it], uo), old: qq(vil, it, HOUR[it], undefined) };
      row.board = []; try { for (const r of (st.ledger.board(vil.dbId) || [])) row.board.push({ item: r.item, qty: r.qty, filled: r.filled, rewItem: r.rewItem, rewQty: r.rewQty }); } catch (e) {}
      for (const it of ITEMS) row.sto[it] = (vil.econ.storage || {})[it];
      const pc = vil.econ._priceCache || {}; row.pc = Object.fromEntries(['food', 'meat', ...ITEMS].map((k) => [k, pc[k]]));
    }
    rows.push(row);
  }
  fs.writeFileSync(OUT, JSON.stringify({ day: st.world && st.world.day, per, rows }));
  console.log('[T2197] 견적 적음', rows.length);
}, 5000);
iv.unref && iv.unref();

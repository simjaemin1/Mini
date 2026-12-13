// (@regress 없음 · T2193 봇 · 값 무변) 1초마다 마을 하나(T2193_VIL)의 곳간 약초 · 게시판 약초 줄을 적는다. 읽기만.
'use strict';
const fs = require('fs'), path = require('path');
const OUT = process.env.T2193_OBS, VIL = process.env.T2193_VIL; if (!OUT || !VIL) return;
const iv = setInterval(() => {
  let V; try { V = require(path.join(__dirname, '../../server/villages.js')); } catch (e) { return; }
  let st; try { st = V.__t740(); } catch (e) { return; }
  if (!st || !st.villages || !st.ledger) return;
  const vil = st.villages.find((x) => x.name === VIL); if (!vil) return;
  let row = null; try { row = (st.ledger.board(vil.dbId) || []).filter((r) => r.item === 'herb').map((r) => ({ qty: r.qty, filled: r.filled, rewItem: r.rewItem, rewQty: r.rewQty })); } catch (e) {}
  fs.appendFileSync(OUT, JSON.stringify({ t: Date.now(), herb: +((vil.econ && vil.econ.storage && vil.econ.storage.herb) || 0), food: +((vil.econ && vil.econ.storage && vil.econ.storage.food) || 0), board: row }) + '\n');
}, 1000);
iv.unref && iv.unref();

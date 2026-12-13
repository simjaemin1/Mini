// (러너 밖 · T2172 덧 · 읽기만) 날 100 db 의 열린 게시판 부탁: 마을이 삯으로 약속한 양(남은 몫 · trade.js reservedRewards 와 같은 올림) ÷ 그 품목 곳간
// 쓰는 법: node 계측/T2172_2026-12-12/ded172.js <db>  → 표 + @@ json(② 후보: 곡식 삯 · 돌/통나무 부탁 마을)
'use strict';
const { DatabaseSync } = require('node:sqlite');
const db = new DatabaseSync(process.argv[2], { readOnly: true });
const V = new Map();
for (const r of db.prepare('select id,name,econ_state from villages').all()) { let e; try { e = JSON.parse(r.econ_state); } catch (x) { continue; } V.set(r.id, { name: r.name, sto: e.storage || {} }); }
const per = new Map();
for (const q of db.prepare('select vid,item,qty,filled,rew_item,rew_qty from village_requests').all()) {
  const left = q.qty - q.filled; if (!q.rew_item || !(q.rew_qty > 0) || !(left > 0)) continue;
  const o = per.get(q.vid) || { vid: q.vid, res: {}, reqs: [] }; per.set(q.vid, o);
  const n = Math.ceil(q.rew_qty * left / q.qty - 1e-9); o.res[q.rew_item] = (o.res[q.rew_item] || 0) + n; o.reqs.push([q.item, q.qty, q.filled, q.rew_item, q.rew_qty]);
}
const rows = [];
for (const [vid, o] of per) { const v = V.get(vid); if (!v) continue; for (const [k, n] of Object.entries(o.res)) { const st = +v.sto[k] || 0; rows.push({ vid, name: v.name, res: k, n, stock: +st.toFixed(1), pct: st > 0 ? 100 * n / st : Infinity }); } }
const food = rows.filter((r) => r.res === 'food').sort((a, b) => a.pct - b.pct);
const med = (a) => a.length ? a[Math.floor(a.length / 2)] : null;
console.log(`곡식 삯이 걸린 마을 ${food.length}/${V.size} · 약속 ÷ 곳간 가운데 ${med(food.map((r) => r.pct)).toFixed(1)} % · 가장 큰 것 ${food[food.length - 1].name} ${food[food.length - 1].pct.toFixed(1)} % · 곳간보다 큰 마을 ${food.filter((r) => r.pct > 100).length} · 25 % 몫보다 큰 마을 ${food.filter((r) => r.pct > 75).length}(곳간 − 약속 < 25 %)`);
console.log('| 마을 | 품목 | 약속(남은 몫) | 곳간 | 약속 ÷ 곳간 |'); console.log('|---|---|---|---|---|');
for (const r of rows.sort((a, b) => b.pct - a.pct)) console.log(`| ${r.name} | ${r.res} | ${r.n} | ${r.stock} | ${isFinite(r.pct) ? r.pct.toFixed(1) + ' %' : '곳간 0'} |`);
const cand = [...per.values()].filter((o) => o.reqs.some((q) => q[3] === 'food' && (q[0] === 'stone' || q[0] === 'wood'))).map((o) => ({ vid: o.vid, name: V.get(o.vid) && V.get(o.vid).name, reqs: o.reqs.filter((q) => q[3] === 'food') }));
console.log('@@' + JSON.stringify({ n: food.length, med: med(food.map((r) => r.pct)), max: food[food.length - 1], cand }));

#!/usr/bin/env node
// T2469 — 손님 판에 쓸 세계: 상한이 서기 앞에 저장된 부탁은 약속대로 두는 것이 제품이라, 그대로 띄우면 손님이 옛 삯을 본다. 사본의 부탁 줄에 상한을 적어 "켠 채 살아온 세계"로 만든다.
//   node capworld.js <cap.js 가 낸 json> <세계 db> <낼 db>
'use strict';
const fs = require('fs'), [J, A, B] = process.argv.slice(2), SQL = require(require('path').join(__dirname, '../../node_modules/better-sqlite3'));
fs.copyFileSync(A, B); const d = SQL(B), R = JSON.parse(fs.readFileSync(J)).rows.filter((r) => r.set); let n = 0, c = 0;
for (const col of ['rew_due', 'rew_cap']) if (!d.prepare('PRAGMA table_info(village_requests)').all().some((x) => x.name === col)) d.exec(`ALTER TABLE village_requests ADD COLUMN ${col} REAL`);
const q = d.prepare('select rew_qty from village_requests where vid=? and item=?'), u1 = d.prepare('update village_requests set rew_qty=? where vid=? and item=?'), u2 = d.prepare('update village_requests set rew_cap=? where vid=? and item=?');
for (const r of R) { const o = q.get(r.vid, r.item); if (!o) continue; if (r.set.cap != null) { u2.run(r.set.cap, r.vid, r.item); c++; } else if (r.set.rq < o.rew_qty) { u1.run(r.set.rq, r.vid, r.item); n++; } }
d.pragma('wal_checkpoint(TRUNCATE)'); console.log(`부탁 ${R.length} · 삯 줄임 ${n} · 상한 칸 ${c} · 가장 큰 곡식 삯 ${d.prepare("select max(rew_qty) m from village_requests where rew_item='food'").get().m}`); d.close();

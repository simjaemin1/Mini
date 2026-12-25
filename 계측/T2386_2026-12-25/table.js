'use strict';
// T2386 계측(제품 무변) — ① 익힌 음식 부탁이 받는 이름 · 열량 · 몫 ② 곡식(`food`) 부탁과 농사 물건의 열량 · 넣기 표 칸
//   쓰는 법: node 계측/T2386_2026-12-25/table.js
const path = require('path'), os = require('os'), fs = require('fs'), S = (f) => require(path.join(__dirname, '..', '..', 'server', f)), DB = path.join(os.tmpdir(), `t2386-${process.pid}.db`);
Object.assign(process.env, { ZONE_ID: 'hanbando', ENABLE_VILLAGES: '0', PORT: String(39000 + process.pid % 900), DB_PATH: DB });
const l = console.log; console.log = console.warn = () => {}; S('zone.js'); console.log = l;
const K = S('kcal.js'), W = S('weights.js'), E = S('events.js'), V = S('villages.js'), C = S('crops.js'), G = S('fish-grill.js'), M = V.playerVillageDepositMap(), D = E.buildDeliverable(M), h = D.hunt.get('cooked_food');
l('| 품목 | 이름 | kg | kcal | 부탁 몇 개 몫 |\n|---|---|---|---|---|');
for (const it of Object.keys(h)) l(`| ${it} | ${(G.items()[it] || {}).ko || ''} | ${W.kgOf(it).toFixed(3)} | ${K.kcalOf(it).toFixed(1)} | ${+h[it].toFixed(3)} |`);
l('\n| 농사 물건 | kcal | 곡식 1개(' + K.kcalOf('food') + ') 대비 | 곳간 칸 |\n|---|---|---|---|');
for (const c of C.list().map((c) => c.id)) if (K.kcalOf(c) > 0) l(`| ${c} | ${K.kcalOf(c).toFixed(0)} | ${(K.kcalOf(c) / K.kcalOf('food')).toFixed(3)} | ${M[c] || '없음'} |`);
for (const s of ['', '-wal', '-shm']) fs.rmSync(DB + s, { force: true }); process.exit(0);

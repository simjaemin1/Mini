// [T2486] node dayworld.js <켠 겨울 원본.db> <쓸.db> — 저장된 길의 날을 판의 시계(손님 판 날 319 · econ 날 318)에 맞춘 사본.
//   왜: 이 세계는 하루 250 ms 판이 만들어 길 줄의 날이 70억대다. 하루 24분 손님 판에서 띄우면 첫 날 바뀜에 그 차이만큼 한꺼번에 닳아 길 하루 셈이 2.6초가 된다(보고/T2485 1절).
'use strict';
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '..', '..'), RG = require(path.join(R, 'server', 'road-grid.js')), [, , A, B] = process.argv;
fs.copyFileSync(A, B); const d = new (require('better-sqlite3'))(B), m = d.prepare("SELECT data FROM world_meta WHERE zone='hanbando'").get(), M = JSON.parse(m.data);
const o = M.t742['zone.t1382RoadOff'].o, sh = o - 1; M.t742['zone.t1382RoadOff'].o = 1;   // 뜰 때 길의 날 319 = econ 날 318 + 1
let n = 0, hi = -Infinity; const up = d.prepare("UPDATE road_chunks SET data=? WHERE zone='hanbando' AND ck=?");
d.transaction(() => { d.prepare("UPDATE world_meta SET data=? WHERE zone='hanbando'").run(JSON.stringify(M));
  for (const r of d.prepare("SELECT ck, data FROM road_chunks WHERE zone='hanbando'").all()) { const p = RG.decodeChunk(r.data); for (let j = 0; j < p.n; j++) { p.d[j] -= sh; if (p.d[j] > hi) hi = p.d[j]; n++; } up.run(RG.encodeChunk(p), r.ck); } })();
d.pragma('wal_checkpoint(TRUNCATE)'); d.close(); console.log(`길 칸 ${n} · 가장 늦은 날 ${hi} · 옮긴 몫 ${sh}`);

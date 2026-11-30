'use strict';
// census-summary.js <판 폴더> <안끊음:껐다켠:저장날>… — 저장 날 순간(껐다 켠 판 되살림 직후)의 조건 센서스 한 줄씩.
const fs = require('fs'), path = require('path');
const R = process.argv[2];
for (const a of process.argv.slice(3)) {
  const [u, c, d] = a.split(':'); const rd = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return null; } };
  const U = rd(path.join(R, u, 'obs', `census-${u}-d${d}.json`)), C = rd(path.join(R, c, 'obs', `census-${c}-d${d}-first.json`));
  const f = (X) => X ? { 인구: X.pop, 전쟁: X.wars, 전쟁몸단계: X.warBodyPhases, 캐러밴몸: X.caravanBodies, 사냥꾼: X.hunters, 토벌일감: X.t1447Jobs, 날씨중인마을: (X.weather || []).length, 다리: X.bridges ? { 수: X.bridges.length, 낡은: X.bridges.filter((b) => b[3] != null && b[3] < 1).length, 몫더미든: X.bridges.filter((b) => b[4]).length } : null, 건물번호: X.buildingIds, 가상건물vb: X.vb } : null;
  console.log(JSON.stringify({ 쌍: `${u}↔${c}`, 저장날: +d, 안끊음: f(U), 켠판: f(C) }));
}

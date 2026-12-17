// sum30.js <이름…> — live.jsonl 세 팔 날별 표 + 끝 공통 날의 가장 달라진 마을 셋(켬 ↔ 끔)
const fs = require('fs'); const names = process.argv.slice(2); const R = {};
for (const n of names) { const L = fs.readFileSync((process.env.SUMROOT || '/home/user/t2119') + '/' + n + '/live.jsonl', 'utf8').trim().split('\n').map((s) => JSON.parse(s)); const m = {}; for (const o of L) m[o.d] = o; R[n] = m; }
const days = Object.keys(R[names[0]]).map(Number).filter((d) => names.every((n) => R[n][d])).sort((a, b) => a - b);
console.log('날 | ' + names.map((n) => n + ' 사람 · 굶어 · 빈 · 곡식 · 나무 · 밭(심긴/빈/영토밖) · 개간 누계 · 하루 초').join(' | '));
for (const d of days) {
  console.log(d + ' | ' + names.map((n) => { const o = R[n][d], p = R[n][d - 1]; const sec = p ? o.up - p.up : '-'; const T = o.t1422 || {}; return [o.pop, o.fd, o.empty, o.fe, o.wood, o.farm + '(' + o.planted + '/' + o.unplanted + '/' + o.outTerr + ')', 'c' + (T.clear | 0) + ' b' + (T.build | 0) + ' t' + (T.terr | 0) + ' f' + (T.food | 0) + ' w' + (T.wood | 0), sec + 's'].join(' · '); }).join(' | '));
}
const last = days[days.length - 1]; console.log('끝 공통 날', last);
for (const n of names.slice(1)) {
  const a = R[names[0]][last].vrow, b = R[n][last].vrow; const rows = Object.keys(a).map((k) => ({ k, off: a[k], on: b[k], dPop: (b[k] || [0])[0] - a[k][0], dFarm: (b[k] || [0, 0, 0])[2] - a[k][2] }));
  rows.sort((x, y) => (Math.abs(y.dFarm) + 10 * Math.abs(y.dPop)) - (Math.abs(x.dFarm) + 10 * Math.abs(x.dPop)));
  console.log(n + ' ↔ ' + names[0] + ' 가장 달라진 셋 [사람 · 굶어 · 밭 · 심긴 · 곡식]:'); for (const r of rows.slice(0, 3)) console.log('  ' + r.k + ' 끔 ' + JSON.stringify(r.off) + ' → ' + JSON.stringify(r.on));
  const lab = {}; for (const d of days) for (const [k, v] of Object.entries(R[n][d].lab || {})) lab[k] = (lab[k] | 0) + v; console.log('  곁일 표지 몸 일 표본 합', JSON.stringify(lab));
}

'use strict';
// node cmp-ear.js A.jsonl B.jsonl — 쉼터 귀 두 줄 파일을 마을(순서대로)별로 견준다
const fs = require('fs');
const rd = (f) => fs.readFileSync(f, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
const A = rd(process.argv[2]), B = rd(process.argv[3]);
const key = (r) => r.dbId;
const mb = new Map(B.map((r) => [key(r), r]));
const js = (x) => JSON.stringify(x);
let n = 0;
console.log(`A ${A.length} 마을 · B ${B.length} 마을 (day ${A[0] && A[0].day} / ${B[0] && B[0].day})`);
console.log('순서 A:', A.map(key).join(','), '\n순서 B:', B.map(key).join(','));
for (const a of A) {
  const b = mb.get(key(a)); if (!b) { console.log('B에 없음', key(a)); continue; }
  const d = [];
  if (js(a.arrive) !== js(b.arrive)) d.push('arrive ' + js(a.arrive) + ' / ' + js(b.arrive));
  if (js(a.cc) !== js(b.cc)) d.push('cc');
  for (const f of ['terr', 'farm', 'pot']) { if (a[f].n !== b[f].n || a[f].sortedH !== b[f].sortedH) d.push(f + ' 원소 ' + a[f].n + '/' + b[f].n); else if (a[f].orderH !== b[f].orderH) d.push(f + ' 차례만'); }
  if (js(a.hc) !== js(b.hc)) { const sa = js(a.hc.slice().sort()), sb = js(b.hc.slice().sort()); d.push('houseCells ' + (sa === sb ? '차례만' : '원소 ' + a.hcN + '/' + b.hcN)); }
  if (js(a.gl) !== js(b.gl)) d.push('granList'); if (js(a.site) !== js(b.site)) d.push('site'); if (js(a.psite) !== js(b.psite)) d.push('psite');
  if (a.ditchN !== b.ditchN) d.push('ditchN'); if (a.wfH !== b.wfH) d.push('wf');
  if (js(a.near) !== js(b.near)) d.push('near');
  if (js(a.result) !== js(b.result)) d.push('결과 ' + js(a.result) + ' / ' + js(b.result));
  if (d.length) { n++; console.log(`마을 ${key(a)}: ${d.join(' · ')}`); }
}
console.log('다른 마을', n);

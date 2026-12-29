#!/usr/bin/env node
// [T2438] node tab38.js [-v] 앞=<판 폴더> 뒤=<판 폴더> … — 집터를 잡은 뒤 움집까지 앞뒤 표(판 폴더마다 run.json · guest92)
//   「터파기 거절」 = 서버가 문 앞이 막혔다고 말한 알림 수 · 「거절 앞에 선 분」 = 첫 거절부터, 이웃한 거절 사이가 60초 안인 틈의 합 · 「잡기 거절」 = 터를 잡을 때 문 앞 때문에 거절된 알림 수
'use strict';
const fs = require('fs'), V = process.argv.includes('-v'), M = (s) => (s == null ? '없음' : (s / 60).toFixed(1)), row = (a) => console.log('| ' + a.join(' | ') + ' |');
row(['마을 · 판', '집터 분', '터파기 거절', '거절 앞에 선 분', '잡기 거절', '움집 단계 분(터 · 1 · 2 · 3)', '움집 선 분', '낮은 허기', '쓰러짐']); row(Array(9).fill('---'));
for (const a of process.argv.slice(2).filter((x) => x.includes('='))) {
  const [n, d] = a.split('=');
  for (const r of JSON.parse(fs.readFileSync(d + '/run.json')).guests) {
    const T = (r.notices || []).filter((q) => /드나들 수 없습니다/.test(String(q[1]))), claim = T.filter((q) => /집터|터를 잡|옮겨/.test(String(q[1])) && !/^문 앞/.test(String(q[1]))), dig = T.filter((q) => !claim.includes(q));
    let st = 0; for (let i = 1; i < dig.length; i++) { const g = dig[i][0] - dig[i - 1][0]; if (g <= 60) st += g; }
    const lo = (r.sick || []).filter((q) => q[1] && typeof q[1].hu === 'number').reduce((b, q) => (!b || q[1].hu < b[1].hu ? q : b), null), h = r.ms;
    row([`${r.vname} ${n}`, M(h['집터']), dig.length, (st / 60).toFixed(1), claim.length, ['움집터', '움집터 1 간이', '움집터 2 간이', '움집터 3 간이'].map((k) => M(h[k])).join(' · '), M(h['움집']), lo ? `${Math.floor(lo[1].hu)}(${M(lo[0])}분)` : '—', (r.downs || []).length]);
    if (V) { let p = ''; for (const q of r.pos) if (h['집터'] != null && q[0] >= h['집터'] - 60 && q[5] !== p) { p = q[5]; console.log(`   ${M(q[0])} (${Math.round(q[1])}, ${Math.round(q[2])}) ${String(p).slice(0, 170)}`); } for (const q of claim.slice(0, 5)) console.log('   알림', M(q[0]), String(q[1]).slice(0, 200)); }
  }
}

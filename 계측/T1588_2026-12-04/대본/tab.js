// T1588 판 표 — node tab.js [판 폴더]  (<태그>.sum.json 을 읽어 tab.json 과 마크다운 표를 낸다 · 빠진 판은 '-')
'use strict';
const fs = require('fs'), path = require('path');
const P = process.argv[2] || path.join(__dirname, '..', '판');
const TAGS = ['off', 'all9', 'no1195', 'no1243', 'no1432', 'no1393', 'no1331', 'noclk', 'only1195', 'only1243', 'base', 'all9nocap'];
const out = {}, rows = [];
const n = (x) => (x == null ? '-' : Number(x).toLocaleString('en-US', { maximumFractionDigits: 0 }));
for (const t of TAGS) {
  let s = null; try { s = JSON.parse(fs.readFileSync(path.join(P, t + '.sum.json'), 'utf8')); } catch (e) {}
  out[t] = s;
  const off = out.off && out.off.popEnd, ratio = (s && off) ? (s.popEnd / off).toFixed(2) : '-';
  rows.push(s ? `| ${t} | ${n(s.popEnd)} | ${ratio} | ${n(s.popMean)} | ${n(s.fd)} | ${n(s.nat)} | ${n(s.empty)} | ${n(s.huntFood)} | ${n(s.farmFood)} |` : `| ${t} | - | - | - | - | - | - | - | - |`);
}
const md = ['| 판 | 인구 끝 | 끔비 끝(판/off) | 인구 평균 | 굶어 죽음 fd | 자연사 nat | 빈 마을 | 사냥으로 들어온 먹을 것 | 밭에서 거둔 것 |', '|---|---:|---:|---:|---:|---:|---:|---:|---:|', ...rows].join('\n');
try { fs.writeFileSync(path.join(P, 'tab.json'), JSON.stringify(out, null, 1)); } catch (e) { console.error('tab.json 못 씀', e.message); }
console.log(md);

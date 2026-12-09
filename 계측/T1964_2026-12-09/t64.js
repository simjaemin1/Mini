// t64.js rows.json — 시드마다 띠(끔 · 끔 + 가짜 일) 와 ⓐ · ⓑ 칸마다 띠 안 / 밖
const R=require(require('path').resolve(process.argv[2]));const by=(t)=>R.find(r=>r.t===t);
const C=[['pop','사람',0],['fd','굶어 죽음',0],['empty','빈 마을',0],['six','여섯 날 400 사람',0],['fe','여섯 농부 1인 먹을 것(곡식 포함)',2],['wat','물가 농촌 열여섯 사람',0],['rice','세계 쌀 값(가운데 · 날 평균)',2],['pm','여섯 내준 ÷ 만든 연장',2]];
const f=(x,k)=>k?x.toFixed(k):Math.round(x).toLocaleString();
for(const s of ['1020','7','42']){const o=by('o-'+s),z=by('z-'+s),a=by('a-'+s),b=by('b-'+s);
console.log(`\n### 시드 ${s}\n\n| 칸 | 끔 | 끔 + 가짜 일 | 띠 | ⓐ 0.72 | ⓑ 0.79 |\n|---|---|---|---|---|---|`);
for(const [k,n,d] of C){const lo=Math.min(o[k],z[k]),hi=Math.max(o[k],z[k]);const m=(x)=>`${f(x[k],d)} ${x[k]>=lo-1e-9&&x[k]<=hi+1e-9?'안':(x[k]>hi?'밖 ↑':'밖 ↓')}`;
console.log(`| ${n} | ${f(o[k],d)} | ${f(z[k],d)} | ${f(lo,d)} ~ ${f(hi,d)} | ${m(a)} | ${m(b)} |`);}}

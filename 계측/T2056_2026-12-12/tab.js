// T2056 묶음.md 표 줄 — node tab.js tag:seed ...
const fs=require('fs');const D='/tmp/t2056/';const f0=(x)=>x==null?'-':Math.round(x).toLocaleString('en-US');
const isTrap=(r)=>{const h=r.hcap!=null?r.hcap:r.housing;return r.N-h>=3&&r.wood<1;};
console.log('| 판 | 날 100 · 200 · 300 · 365 · 400 사람 | 굶어 죽음 | 빈 | 덫 100 · 250 · 400 | 곳간 0 마을-날 | 출생(날 36 ~) | 나무꾼 명-날 | 지은 집(주거 늘어남 50 → 400) | 전쟁 사상 누계 | 도적 털림(약탈 ÷ 캐러밴 출발) | 판 초 |');console.log('|---|---|---|---|---|---|---|---|---|---|---|---|');
for(const ts of process.argv.slice(2)){const [tag,s]=ts.split(':');const tx=fs.readFileSync(D+tag+'-'+s+'.txt','utf8');const m=tx.match(/판 (\/tmp\/sbc-\w+)/)[1];const sec=(tx.match(/sec=(\d+)/)||[])[1];
 const j=JSON.parse(fs.readFileSync(m+'/sbc-'+s+'.json'));const fd=JSON.parse(fs.readFileSync(m+'/sbc-'+s+'.fd-deaths.json')).fdDeadTot;const log=fs.readFileSync(m+'/sbc-'+s+'.log','utf8');
 const war=(log.match(/전쟁 day \d+:[^\n]*?사상 (\d+)/g)||[]).pop();const warN=war?+war.match(/사상 (\d+)/)[1]:0;const rob=+((log.match(/약탈 누계 (\d+)/g)||['0']).pop().match(/\d+/)[0]);const dep=(log.match(/🐂 캐러밴#\d+ 출발/g)||[]).length;
 const o=JSON.parse(fs.readFileSync(D+`obs-${tag}.s${s}.json`));const t=JSON.parse(fs.readFileSync(D+`t04-${tag}.s${s}.json`));const P=o.EX.popDay||{};
 const traps=[100,250,400].map(d=>t.snaps[d]?Object.values(t.snaps[d]).filter(isTrap).length:'-');let lj=0;for(const L of Object.values(o.LJ))lj+=L[0];
 const hg=Object.keys(t.snaps[400]).reduce((x,n)=>x+(t.snaps[400][n].housing-((t.snaps[50][n]||{}).housing||0)),0);
 console.log(`| ${tag} ${s} | ${[100,200,300,365].map(d=>f0(P[d])).join(' · ')} · **${f0(j.eight.pop)}** | ${fd} | ${j.empty} | ${traps.join(' · ')} | ${o.EX.zeroVD||0} | ${f0(o.EX.births)} | ${f0(lj)} | ${f0(hg)} | ${warN} | ${rob} ÷ ${f0(dep)} = ${(100*rob/dep).toFixed(2)} % | ${sec} |`);}

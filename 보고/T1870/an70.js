// T1870 표 — node an70.js  (관찰기 JSON /tmp/t1870/<팔>.json · 판 폴더 /tmp/t1870/<팔>.done 끝)
const fs=require('fs');const f=(x,d=0)=>x==null||!isFinite(x)?'—':(+x).toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d});
const J=p=>{try{return JSON.parse(fs.readFileSync(p))}catch(e){return null}};
const SB={off:'/tmp/sbc-OuWv5p',on68:'/tmp/sbc-aSdB3x'};
for(const a of ['fkrice','fkwood','on']){const d=J('/tmp/t1870/'+a+'.done')?null:(fs.existsSync('/tmp/t1870/'+a+'.done')?fs.readFileSync('/tmp/t1870/'+a+'.done','utf8'):'');const m=d&&d.match(/\/tmp\/sbc-\w+/);if(m)SB[a]=m[0];}
const sum=a=>a.reduce((p,q)=>p+q,0);
let out='### 띠 표(서버 기준선 판틀 · 1020 · 400날 · 가상 시계)\n\n| 팔 | 굶어 죽음 날 200 · 250 · 300 · 400 | 사람 날 100 · 200 · 300 · 400 | 빈 마을 | 기준선과 갈린 첫 날 |\n|---|---|---|---|---|\n';
for(const a of ['off','on68','fkrice','fkwood','on']){const p=SB[a];if(!p)continue;const fd=J(p+'/sbc-1020.fd-deaths.json'),r=J(p+'/sbc-1020.json');if(!fd||!r){out+=`| ${a} | (안 끝남) |\n`;continue;}
 const txt=a==='off'?fs.readFileSync('/tmp/t1868/sbc_off.txt','utf8'):a==='on68'?fs.readFileSync('/tmp/t1868/sbc_on.txt','utf8'):fs.readFileSync('/tmp/t1870/'+a+'.txt','utf8');const g=(txt.match(/econ 날 지문 날 (\d+) 갈림/)||[])[1];const gv=(txt.match(/마을 칸 첫 갈림 = 날 (\d+)/)||[])[1];
 out+=`| ${a} | ${[200,250,300,400].map(d=>f(fd.rows[d-1][1])).join(' · ')} | ${[100,200,300,400].map(d=>f(sum(r.rows[d-1][1]))).join(' · ')} | ${r.empty} | ${g?('econ '+g+' · 마을 칸 '+gv):'같음(400/400)'} |\n`;}
// 직업 · 굶은 마을
const O={};for(const a of ['fkrice','fkwood','on'])O[a]=J('/tmp/t1870/'+a+'.json');
const JN=['재봉사','농부','채집','어부','사냥','나무꾼','그 밖'];
out+='\n### ㉠ 직업 세계 합(그날 · 사람 수)\n\n| 날 | '+['fkrice','fkwood','on'].map(a=>a).join(' | ')+' |\n|---|---|---|---|\n';
const day=(o,d)=>o?o.rows.filter(r=>r[0]===d):[];
for(const d of [1,50,100,200,300,400]){out+=`| ${d} | ${['fkrice','fkwood','on'].map(a=>{const R=day(O[a],d);if(!R.length)return '—';const j=[0,0,0,0,0,0,0];for(const r of R)for(let k=0;k<7;k++)j[k]+=r[3][k];return j.map((x,k)=>JN[k]+' '+x).join(' · ')+' / 사람 '+sum(R.map(r=>r[2]));}).join(' | ')} |\n`;}
out+='\n재봉사 하루 평균(날 1 ~ 400 · 세계 합): '+['fkrice','fkwood','on'].map(a=>{const o=O[a];if(!o)return a+' —';let s=0,n=new Set();for(const r of o.rows){s+=r[3][0];n.add(r[0]);}return a+' '+f(s/n.size,1);}).join(' · ')+'\n';
// 굶은 마을
const starv=o=>{if(!o)return null;const by={};const prev={};for(const r of o.rows){const k=r[1];const d=r[5]-(prev[k]||0);prev[k]=r[5];if(d>0){const b=by[k]||(by[k]={n:0,days:[]});b.n+=d;b.days.push(r[0]);}}return by;};
const S={};for(const a in O)S[a]=starv(O[a]);const nm=(O.on||O.fkrice||O.fkwood||{}).names||[];
out+='\n### ㉡ 굶어 죽은 마을(마을별 누계 · 굶은 날 첫 ~ 끝)\n\n| 마을 | '+Object.keys(S).join(' | ')+' |\n|---|---|---|---|\n';
const vs=new Set();for(const a in S)if(S[a])for(const k in S[a])vs.add(+k);
for(const k of [...vs].sort((x,y)=>x-y))out+=`| ${nm[k]} | ${Object.keys(S).map(a=>{const b=S[a]&&S[a][k];return b?`${b.n} (${b.days[0]} ~ ${b.days[b.days.length-1]})`:'0';}).join(' | ')} |\n`;
const set=a=>new Set(S[a]?Object.keys(S[a]):[]);const ov=(x,y)=>{const A=set(x),B=set(y);let n=0;for(const k of A)if(B.has(k))n++;return `${x} ${A.size} · ${y} ${B.size} · 겹침 ${n} · ${x} 에만 ${A.size-n}`;};
out+='\n겹침: '+[['on','fkrice'],['on','fkwood'],['fkrice','fkwood']].map(([x,y])=>ov(x,y)).join(' / ')+'\n';
// 철별 굶어 죽음
out+='\n철별 굶어 죽음(세계 합): '+Object.keys(S).map(a=>{const o=O[a];if(!o)return a+' —';const W=[[1,200],[201,250],[251,300],[301,400]].map(([lo,hi])=>{let s=0;const prev={};for(const r of o.rows){const d=r[5]-(prev[r[1]]||0);prev[r[1]]=r[5];if(r[0]>=lo&&r[0]<=hi)s+=d;}return lo+'~'+hi+' '+s;});return a+' '+W.join(' · ');}).join(' / ')+'\n';
fs.writeFileSync('/tmp/t1870/an70.md',out);console.log(out);

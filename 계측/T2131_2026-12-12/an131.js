// T2131 둘째 해 표: node an131.js <판 폴더> [이름]
const fs=require('fs'),path=require('path');const D=process.argv[2];
const M={},PP={},FD={};let Z={};
for(const f of fs.readdirSync(D).filter(x=>/^obs\.b\d+\.json$/.test(x)).sort((a,b)=>parseInt(a.slice(5))-parseInt(b.slice(5)))){const j=JSON.parse(fs.readFileSync(path.join(D,f)));Object.assign(M,j.M);Object.assign(PP,j.PP);for(const [d,c] of Object.entries(j.FD))FD[d]=(FD[d]||0)+c;}
for(const f of fs.readdirSync(D).filter(x=>/^z\.b\d+$/.test(x))){const j=JSON.parse(fs.readFileSync(path.join(D,f)));Object.assign(Z,j.Z);}
const days=Object.keys(M).map(Number).sort((a,b)=>a-b);
const tot=(d,k)=>Object.values(M[d]).reduce((s,v)=>s+(+v[k]||0),0);
const rows=[];
for(const d of [100,200,300,400,500,600,700,800]){if(!M[d])continue;const R=M[d];const vs=Object.entries(R);
 const pop=vs.reduce((s,[,v])=>s+v.N,0),empty=vs.filter(([,v])=>v.N===0).length,fd=tot(d,'fd');
 const prev=M[d-100];const shr=prev?vs.filter(([n,v])=>prev[n]&&prev[n].N>0&&v.N<prev[n].N*0.9).length:null;
 const lj=vs.reduce((s,[,v])=>s+((v.c&&v.c.lumberjack)||0),0);
 let zw=0,zt=0,zc=0,zn=0;for(let x=d-99;x<=d;x++){const z=Z[x];if(z){zt+=z[0];zc+=z[1];zw+=z[3];zn+=z[4];}}
 rows.push(`| ${d} | ${pop.toLocaleString()} | ${fd} | ${empty} | ${shr==null?'—':shr} | ${Math.round(tot(d,'wd')).toLocaleString()} | ${zw} / ${zn} | ${lj} | ${(tot(d,'fc')/vs.length).toFixed(0)} | ${zt} · ${zc} | ${tot(d,'war')} | ${tot(d,'emig')} |`);}
console.log('| 날 | 사람 | 굶어 누계 | 빈 | 100날 새 10 % 넘게 준 마을 | 나무 곳간 합 | 나무 0 마을-날(그 100날) | 나무꾼 | 밭 칸/마을 | 도구 · 옷 0 마을-날 | 싸움 죽음 누계 | 떠남 누계 |\n|---|---|---|---|---|---|---|---|---|---|---|---|');rows.forEach(r=>console.log(r));
// 많이 준 다섯(날 800 ↔ 날 300 ~ 800 꼭대기)
const last=days[days.length-1];const names=Object.keys(M[last]);
const sh=names.map(n=>{let pk=0,pd=0;for(const d of days){if(d<300)continue;const v=M[d][n];if(v&&v.N>pk){pk=v.N;pd=d;}}return {n,pk,pd,now:M[last][n].N,r:pk?M[last][n].N/pk:1};}).sort((a,b)=>a.r-b.r).slice(0,5);
console.log('\n| 마을 | 꼭대기(날) → 날 '+last+' | 먼저 떨어진 것(꼭대기 앞뒤 30 % 넘게 · 첫 날) | 꼭대기 뒤 줄어듦 나눔(굶어 · 늙어 · 싸움 · 떠남 · 모든 죽음) |\n|---|---|---|---|');
for(const s of sh){const keys={fe:'먹을 것',wd:'나무 곳간',fc:'밭 칸',tl:'도구'};const first=[];
 for(const [k,lab] of Object.entries(keys)){let pk=0,pkd=null,hit=null;for(const d of days){if(d<200)continue;const v=M[d][s.n];if(!v||v[k]==null)continue;if(v[k]>pk){pk=v[k];pkd=d;hit=null;}else if(hit==null&&pk>0&&v[k]<pk*0.7)hit=d;}if(hit!=null)first.push([hit,lab+' '+pk+'→'+(M[hit][s.n][k])+' 날 '+hit]);}
 first.sort((a,b)=>a[0]-b[0]);const a=M[s.pd][s.n],b=M[last][s.n];
 const c=b.c||{},ca=a.c||{};
 console.log(`| ${s.n} | ${s.pk}(${s.pd}) → ${s.now} | ${first.slice(0,3).map(x=>x[1]).join(' · ')||'없음'} | ${b.fd-a.fd} · ${b.nat-a.nat} · ${b.war-a.war} · ${b.emig-a.emig} · ${b.dead-a.dead} (농부 ${ca.farmer||0}→${c.farmer||0} · 나무꾼 ${ca.lumberjack||0}→${c.lumberjack||0}) |`);}

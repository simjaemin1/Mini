// T2142 덧 — 있는 판 줄(T2052 a2 · a0 1020 730날)에서 100날 창 전쟁 표 · 제품 0 · 새 판 0
const fs=require('fs'),path=require('path');
function load(arm){const d=`/tmp/t2052/${arm}-1020-730`;const sb=path.join(d,fs.readdirSync(d).find(f=>f.startsWith('sbc-')));
 const log=fs.readFileSync(path.join(sb,'sbc-1020.log'),'utf8').split('\n'); const J=JSON.parse(fs.readFileSync(path.join(sb,'sbc-1020.json')));
 const days=new Map(); const scr=[]; let pend=[];
 for(const l of log){ let m=l.match(/전쟁 day (\d+): 선포 (\d+)\[([^\]]*)\] 전투 (\d+)\(공승(\d+)\/방승(\d+)\) 사상 (\d+) 노획 (\d+) · 활성 (\d+) 조공 (\d+) · 실체 몸 (\d+) 교전 (\d+)/);
  if(m){const d=+m[1];const R={};for(const p of m[3].split('·')){const q=p.match(/(\D+)(\d+)/);if(q)R[q[1]]=+q[2];}
   days.set(d,{d,decl:+m[2],R,bat:+m[4],aw:+m[5],dw:+m[6],cas:+m[7],loot:+m[8],act:+m[9],trib:+m[10]}); for(const s of pend) scr.push(Object.assign(s,{d})); pend=[]; continue;}
  m=l.match(/⚔️ (\S+) ★긴급 소집\(scramble\)[^:]*: 주민 (\d+)명/); if(m) pend.push({v:m[1],n:+m[2]}); }
 return {days,scr,J,names:J.names};}
const W=[[1,100],[101,200],[201,300],[301,400],[401,500],[501,600],[601,700],[701,730]];
function table(arm){const {days,scr,J,names}=load(arm); const rows=new Map(J.rows.map(r=>[r[0],r]));
 const get=(d)=>{for(let x=d;x>=0;x--) if(days.has(x)) return days.get(x); return {decl:0,R:{},bat:0,aw:0,dw:0,cas:0,loot:0,trib:0};};
 const out=[];
 for(const [a,b] of W){const A=get(a-1),B=get(b);const pop=(d)=>{const r=rows.get(d);return r?r[1].reduce((x,y)=>x+y,0):null;};
  const R={};for(const k of new Set([...Object.keys(A.R),...Object.keys(B.R)])) R[k]=(B.R[k]||0)-(A.R[k]||0);
  // 싸운 날(전투 늚) 마을별 사람 줄어듦(그날 Δ − 그 마을 창 평균 Δ) — 전쟁 죽음 마을 추정
  const dV=new Map(); let batDays=[];
  for(let d=a;d<=b;d++){const p=get(d),q=get(d-1); if(p.cas>q.cas) batDays.push([d,p.cas-q.cas]);}
  const meanD=names.map((_,i)=>{const r0=rows.get(a-1)||rows.get(a),r1=rows.get(b);return r0&&r1?(r1[1][i]-r0[1][i])/(b-a+1):0;});
  for(const [d,c] of batDays){const r=rows.get(d),r0=rows.get(d-1);if(!r||!r0)continue; for(let i=0;i<names.length;i++){const x=(r[1][i]-r0[1][i])-meanD[i]; if(x< -3) dV.set(names[i],(dV.get(names[i])||0)+x);} }
  const sc=new Map();for(const s of scr) if(s.d>=a&&s.d<=b) sc.set(s.v,(sc.get(s.v)||0)+1);
  out.push({win:`${a}-${b}`,decl:B.decl-A.decl,R,bat:B.bat-A.bat,aw:B.aw-A.aw,dw:B.dw-A.dw,cas:B.cas-A.cas,loot:B.loot-A.loot,trib:B.trib-A.trib,popA:pop(a),popB:pop(b),
   batDays:batDays.map(x=>x.join(':')).join(' '),dropAll:[...dV].sort((x,y)=>x[1]-y[1]).map(([k,v])=>k+' '+Math.round(v)).join(' · '),drop:[...dV].sort((x,y)=>x[1]-y[1]).slice(0,5).map(([k,v])=>k+' '+Math.round(v)).join(' · '),scr:[...sc].sort((x,y)=>y[1]-x[1]).map(([k,v])=>k+(v>1?'×'+v:'')).join(' · ')});}
 return {out,scr,last:get(730)};}
const res={a2:table('a2'),a0:table('a0')};fs.writeFileSync('/tmp/t2142/war.json',JSON.stringify(res,null,1));
for(const k of ['a2','a0']){console.log('==',k);for(const o of res[k].out) console.log(JSON.stringify(o));}
// 둘째 해(401-730) 모음
for(const k of ['a2','a0']){const o=res[k].out.filter(x=>+x.win.split('-')[0]>400);const agg=new Map();let cas=0,decl=0;const R={};let pops=[];
 for(const x of o){cas+=x.cas;decl+=x.decl;for(const [r,n] of Object.entries(x.R))R[r]=(R[r]||0)+n; for(const p of x.dropAll.split(' · ').filter(Boolean)){const [v,n]=p.split(' ');agg.set(v,(agg.get(v)||0)+(+n));}}
 const top=[...agg].sort((a,b)=>a[1]-b[1]);const tot=top.reduce((s,x)=>s+x[1],0);
 const avgPop=Math.round(o.reduce((s,x)=>s+(x.popA+x.popB)/2,0)/o.length);
 console.log(k,'둘째해 사상',cas,'선포',decl,JSON.stringify(R),'평균 사람',avgPop,'추정 줄어듦 합',tot,'위5',top.slice(0,5).map(x=>x.join(' ')).join(' · '),'위5 몫',(top.slice(0,5).reduce((s,x)=>s+x[1],0)/tot*100).toFixed(0)+'%','마을 수',top.length);}

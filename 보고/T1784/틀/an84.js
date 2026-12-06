const fs=require('fs');const F=require('/home/user/Mini/sim/t1650-forest.json').villages;
const f=(x,d=0)=>x==null||!isFinite(x)?'—':(+x).toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d});const pc=(a,b,d=1)=>b>0?f(a/b*100,d)+' %':'—';
const thinOf=(seed)=>{const L=seed==='1020'?fs.readFileSync('/tmp/t1732/y/on32.jsonl','utf8'):fs.readFileSync('/tmp/t1744/y/c7off.jsonl','utf8');const y=L.trim().split('\n').map(JSON.parse).filter(l=>l.year===10).pop();const g={};for(const x of y.vil){if(!(x[1]>0)||x[7]==null)continue;g[x[0]]=x[7]<0.4;}return g;};
const NAME={a:'㉰',b:'㉲',c:'㉲ + ⓡ',d:'㉲ + ⓡ + 출생 값'};const ARMS=['a','b','c','d'];
let out='';const RES={};
for(const seed of ['1020','7']){const thin=thinOf(seed);const A={};
 for(const k of ARMS){const P=`/tmp/t1784/y/${k}${seed}.jsonl`;A[k]={L:fs.readFileSync(P,'utf8').trim().split('\n').map(JSON.parse).slice(-2),YX:JSON.parse(fs.readFileSync(P+'.yx.json')),YB:JSON.parse(fs.readFileSync(P+'.yb.json')),DV:JSON.parse(fs.readFileSync(P+'.dv.json'))};}
 const S={};
 for(const k of ARMS){const o={};for(const y of [1,2]){let fd=0,fv=0,tn=0,tnc=0,L=0,b=0,fo=0,pd=0;for(const n in A[k].YX){const x=A[k].YX[n][y];if(!x)continue;const d=(x.fd1||0)-(x.fd0||0);fd+=d;if(d>0)fv++;L+=x.L;if(thin[n]){tn+=x.shNC;tnc+=x.nc;}}
   for(const n in A[k].YB){const x=A[k].YB[n][y];if(!x)continue;b+=x.b;fo+=x.food;pd+=x.pd;}
   const l=A[k].L.find(z=>z.year===y);let p=0,q=0;for(const x of l.vil){if(!thin[x[0]]||x[7]==null)continue;p+=x[7]*F[x[0]].S0;q+=F[x[0]].S0;}
   o[y]={fd,fv,b,pop:l.pop,thin:p/q,sh:tn/tnc,fo:fo/pd,L:L/365};}S[k]=o;}
 RES[seed]=S;
 out+=`\n### 시드 ${seed} — 부팅 두 해 (해 1 / 해 2)\n\n| 팔 | 굶어 죽음 | 굶어 죽은 마을 | 출생 | 사람 날 365 / 730 | 얇은 숲 해 끝 | 얇은 마을 추위 없는 날 모자람 | 식량 일꾼 몫 | 나무 일 명-날/날 |\n|---|---|---|---|---|---|---|---|---|\n`;
 for(const k of ARMS){const o=S[k];const J=(fn)=>fn(o[1])+' / '+fn(o[2]);out+=`| ${NAME[k]} | ${J(x=>f(x.fd))} | ${J(x=>f(x.fv))} | ${J(x=>f(x.b))} | ${J(x=>f(x.pop))} | ${J(x=>f(x.thin,2))} | ${J(x=>f(x.sh*100,1)+' %')} | ${J(x=>f(x.fo*100,1)+' %')} | ${J(x=>f(x.L,1))} |\n`;}
 // top 3 of b
 const by={};for(const r of A.b.DV){const n=r[1];(by[n]||(by[n]=[])).push(r);}
 const tot=Object.keys(by).map(n=>{const a=by[n];return [n,a[a.length-1][5]-a[0][5]+0];}).sort((p,q)=>q[1]-p[1]).slice(0,3);
 const byA={};for(const r of A.a.DV){const n=r[1];(byA[n]||(byA[n]=[])).push(r);}
 out+=`\n**㉲ 가장 굶은 세 마을(두 해 굶어 죽음) — 굶기 120날 앞부터 10날 줄 · ㉲ / ㉰ 같은 마을**\n`;
 const agg=[];
 for(const [n,t] of tot){const B=by[n],Aa=byA[n];const first=B.findIndex((r,i)=>i>0&&r[5]>B[i-1][5]);const d0=Math.max(0,B[first][0]-120);
  out+=`\n${n} — ㉲ 두 해 굶어 죽음 ${t} · ㉰ ${Aa[Aa.length-1][5]-Aa[0][5]} · ㉲ 첫 굶어 죽음 날 ${B[first][0]}\n\n| 날 | 사람 | 출생(10날) | 굶는 사람 | 굶어 죽음 누계 | 곳간 식량 날치 | 식량 일꾼 몫 | 나무 일 명-날 | 곳간 나무 · 땔감 바람 날치 | 사람 ≥ K |\n|---|---|---|---|---|---|---|---|---|---|\n`;
  const ga={b:0,a:0,fwb:[],fwa:[],Lb:0,La:0};
  for(let d=d0;d<=B[first][0]+10;d+=10){const w=(X)=>X.filter(r=>r[0]>=d&&r[0]<d+10);const rb=w(B),ra=w(Aa);if(!rb.length)continue;const e=rb[rb.length-1],ea=ra[ra.length-1];
   const sb=rb.reduce((s,r)=>s+r[3],0),sa=ra.reduce((s,r)=>s+r[3],0);
   if(d<B[first][0]){ga.b+=sb;ga.a+=sa;ga.fwb.push(e[2]?e[7]/e[2]:0);ga.fwa.push(ea[2]?ea[7]/ea[2]:0);ga.Lb+=rb.reduce((s,r)=>s+r[8],0);ga.La+=ra.reduce((s,r)=>s+r[8],0);}
   const J=(x,y)=>x+' / '+y;
   out+=`| ${d} | ${J(e[2],ea[2])} | ${J(sb,sa)} | ${J(e[4],ea[4])} | ${J(e[5]-B[0][5],ea[5]-Aa[0][5])} | ${J(f(e[6],1),f(ea[6],1))} | ${J(pc(e[7],e[2],0),pc(ea[7],ea[2],0))} | ${J(f(rb.reduce((s,r)=>s+r[8],0),0),f(ra.reduce((s,r)=>s+r[8],0),0))} | ${J(f(e[10],1),f(ea[10],1))} | ${J(e[11]?e[11][0]:'—',ea[11]?ea[11][0]:'—')} |\n`;}
  const m=a=>a.reduce((s,x)=>s+x,0)/a.length;
  out+=`\n굶기 앞 120날: 출생 ㉲ ${ga.b} ↔ ㉰ ${ga.a}(${ga.a?f((ga.b/ga.a-1)*100,0)+' %':'—'}) · 식량 일꾼 몫 평균 ${f(m(ga.fwb)*100,1)} ↔ ${f(m(ga.fwa)*100,1)} % · 나무 일 명-날 ${f(ga.Lb)} ↔ ${f(ga.La)}\n`;
  agg.push({n,t,...ga,fwbm:m(ga.fwb),fwam:m(ga.fwa)});}
 RES[seed].top=agg;}
console.log(out);fs.writeFileSync('/tmp/t1784/an/an84.res.json',JSON.stringify(RES));

const fs=require('fs');const F=require('/home/user/Mini/sim/t1650-forest.json').villages;
const f=(x,d=0)=>x==null||!isFinite(x)?'—':(+x).toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d});const pc=(a,b)=>b>0?f(a/b*100,1)+' %':'—';
const thinOf=(seed)=>{const L=seed==='1020'?fs.readFileSync('/tmp/t1732/y/on32.jsonl','utf8'):fs.readFileSync('/tmp/t1744/y/c7off.jsonl','utf8');const y=L.trim().split('\n').map(JSON.parse).filter(l=>l.year===10).pop();const g={};for(const x of y.vil){if(!(x[1]>0)||x[7]==null)continue;g[x[0]]=x[7]<0.4;}return g;};
let out='';const RES={};
for(const seed of ['1020','7']){const thin=thinOf(seed);const A={};for(const k of ['p','q']){const P=`/tmp/t1771/y/${k}${seed}.jsonl`;A[k]={L:fs.readFileSync(P,'utf8').trim().split('\n').map(JSON.parse).slice(-10),YX:JSON.parse(fs.readFileSync(P+'.yx.json')),YB:JSON.parse(fs.readFileSync(P+'.yb.json'))};}
 out+=`\n### 부팅 시드 ${seed} (㉰ / ㉲ · ⓡ 나머지 끔)\n\n| 해 | 굶어 죽음 | 얇은 마을 추위 없는 날 모자람 | 세계 추위 없는 날 모자람 | 세계 추위 있는 날 모자람 | 얇은 숲 해 끝 | 사람 | 출생 | 식량 일꾼 몫 |\n|---|---|---|---|---|---|---|---|---|\n`;
 for(let y=1;y<=10;y++){const r=['p','q'].map(k=>{const o={fd:0,tn:0,tnc:0,n:0,nc:0,c:0,cc:0};for(const n in A[k].YX){const x=A[k].YX[n][y];if(!x)continue;o.fd+=(x.fd1||0)-(x.fd0||0);o.n+=x.shNC;o.nc+=x.nc;o.c+=x.shC;o.cc+=x.c;if(thin[n]){o.tn+=x.shNC;o.tnc+=x.nc;}}
   const l=A[k].L.find(z=>z.year===y);let p=0,q=0;for(const x of l.vil){if(!thin[x[0]]||x[7]==null)continue;p+=x[7]*F[x[0]].S0;q+=F[x[0]].S0;}o.thin=p/q;o.pop=l.pop;
   let b=0,fo=0,pd=0;for(const n in A[k].YB){const x=A[k].YB[n][y];if(!x)continue;b+=x.b;fo+=x.food;pd+=x.pd;}o.b=b;o.fo=fo/pd;return o;});
  (RES[seed]||(RES[seed]={}))[y]=r;const J=fn=>r.map(fn).join(' / ');
  out+=`| ${y} | ${J(o=>f(o.fd))} | ${J(o=>pc(o.tn,o.tnc))} | ${J(o=>pc(o.n,o.nc))} | ${J(o=>pc(o.c,o.cc))} | ${J(o=>f(o.thin,2))} | ${J(o=>f(o.pop))} | ${J(o=>f(o.b))} | ${J(o=>f(o.fo*100,1)+' %')} |\n`;}}
console.log(out);fs.writeFileSync('/tmp/t1771/an/boot.res.json',JSON.stringify(RES));

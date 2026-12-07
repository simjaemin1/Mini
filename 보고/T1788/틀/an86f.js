const fs=require('fs');const F=require('/home/user/Mini/sim/t1650-forest.json').villages;
const f=(x,d=0)=>x==null||!isFinite(x)?'—':(+x).toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d});
const med=a=>{const b=a.filter(x=>x!=null&&isFinite(x)).sort((p,q)=>p-q);return b.length?b[Math.floor(b.length/2)]:null;};
const thinOf=(seed)=>{const L=seed==='1020'?fs.readFileSync('/tmp/t1732/y/on32.jsonl','utf8'):fs.readFileSync('/tmp/t1744/y/c7off.jsonl','utf8');const y=L.trim().split('\n').map(JSON.parse).filter(l=>l.year===10).pop();const g={};for(const x of y.vil){if(!(x[1]>0)||x[7]==null)continue;g[x[0]]=x[7]<0.4;}return g;};
const ARMS=[['a','㉰','/tmp/t1784/y/a','/tmp/t1786/y/a'],['e','㉰ + 어린나무 값(T1746)','/tmp/t1786/y/e','/tmp/t1786/y/e'],['f','㉰ + 나무 값 목표(T1725)','/tmp/t1786/y/f','/tmp/t1786/y/f'],['b','㉲','/tmp/t1784/y/b','/tmp/t1786/y/b'],['g','㉰ + ⓡ','/tmp/t1786/y/g','/tmp/t1786/y/g'],['c','㉲ + ⓡ','/tmp/t1784/y/c','/tmp/t1786/y/c'],['d','㉲ + ⓡ + 출생 값','/tmp/t1784/y/d','/tmp/t1786/y/d'],['h','㉰ + ⓡ + ⓕ','/tmp/t1788/y/h','/tmp/t1788/y/h'],['i','㉲ + ⓡ + ⓕ','/tmp/t1788/y/i','/tmp/t1788/y/i']];
let out='';const RES={};
for(const seed of ['1020','7']){const thin=thinOf(seed);RES[seed]={};
 out+=`\n### 시드 ${seed} — 부팅 두 해 (해 1 / 해 2)\n\n| 팔 | 굶어 죽음 | 굶어 죽은 마을 | 출생 | 사람 날 365 / 730 | 얇은 숲 해 끝 | 얇은 마을 추위 없는 날 모자람 | 식량 일꾼 몫 | 나무 일 명-날/날 | 세계 나무 내보냄 날 0 ~ 239 |\n|---|---|---|---|---|---|---|---|---|---|\n`;
 for(const [k,name,P0,PR] of ARMS){const P=P0+seed+'.jsonl';if(!fs.existsSync(P+'.yx.json')){out+=`| ${name} | (판 없음) |\n`;continue;}
  const L=fs.readFileSync(P,'utf8').trim().split('\n').map(JSON.parse).slice(-2),YX=JSON.parse(fs.readFileSync(P+'.yx.json')),YB=JSON.parse(fs.readFileSync(P+'.yb.json'));
  const o={};for(const y of [1,2]){let fd=0,fv=0,tn=0,tnc=0,Lw=0,b=0,fo=0,pd=0;for(const n in YX){const x=YX[n][y];if(!x)continue;const d=(x.fd1||0)-(x.fd0||0);fd+=d;if(d>0)fv++;Lw+=x.L;if(thin[n]){tn+=x.shNC;tnc+=x.nc;}}
   for(const n in YB){const x=YB[n][y];if(!x)continue;b+=x.b;fo+=x.food;pd+=x.pd;}
   const l=L.find(z=>z.year===y);let p=0,q=0;for(const x of l.vil){if(!thin[x[0]]||x[7]==null)continue;p+=x[7]*F[x[0]].S0;q+=F[x[0]].S0;}o[y]={fd,fv,b,pop:l.pop,thin:p/q,sh:tn/tnc,fo:fo/pd,L:Lw/365};}
  let we=null;const RX=PR+seed+'.jsonl.rx.json';if(fs.existsSync(RX)){we=0;for(const r of JSON.parse(fs.readFileSync(RX)))if(r[2]==='wood'&&r[3]==='exp'&&r[0]<240)we+=r[4];}
  RES[seed][k]={...o,we};const J=fn=>fn(o[1])+' / '+fn(o[2]);
  out+=`| ${name} | ${J(x=>f(x.fd))} | ${J(x=>f(x.fv))} | ${J(x=>f(x.b))} | ${J(x=>f(x.pop))} | ${J(x=>f(x.thin,2))} | ${J(x=>f(x.sh*100,1)+' %')} | ${J(x=>f(x.fo*100,1)+' %')} | ${J(x=>f(x.L,1))} | ${f(we)} |\n`;}
 // 덧붙임: 나무 쥔 채 굶는 마을-날 (a, b · 해 1)
 out+=`\n**해 1 · 굶는 사람이 있는데 곳간 나무가 땔감 바람 30날치 넘는 마을-날 (${seed})**\n\n| 팔 | 굶는 사람 있는 마을-날 | 그중 나무 30날치 넘음 | 그 마을-날 나무 값 ÷ 기준 가운데 | 식량 값 ÷ 기준 가운데 | 그 마을-날 내보낸 나무 합 kg 꼴 단위 | 그 마을-날 수 마을 |\n|---|---|---|---|---|---|---|\n`;
 for(const k of ['a','b']){const DV=JSON.parse(fs.readFileSync(`/tmp/t1786/y/${k}${seed}.jsonl.dv.json`)).filter(r=>r[0]<365);const RX=JSON.parse(fs.readFileSync(`/tmp/t1786/y/${k}${seed}.jsonl.rx.json`));const ex={};for(const r of RX)if(r[2]==='wood'&&r[3]==='exp'){const key=r[0]+'|'+r[1];ex[key]=(ex[key]||0)+r[4];}
  const st=DV.filter(r=>r[4]>0),hold=st.filter(r=>r[10]!=null&&r[10]>30);const vs=new Set(hold.map(r=>r[1]));
  const wp=hold.map(r=>r[15]),fp=hold.map(r=>r[14]);const exs=hold.reduce((s,r)=>s+(ex[r[0]+'|'+r[1]]||0),0);
  RES[seed]['hold_'+k]={st:st.length,hold:hold.length,wp:med(wp),fp:med(fp),exs,vs:vs.size,wpAll:med(st.map(r=>r[15])),fpAll:med(st.map(r=>r[14]))};
  out+=`| ${k==='a'?'㉰':'㉲'} | ${st.length} | ${hold.length} | ${f(med(wp),2)} | ${f(med(fp),2)} | ${f(exs)} | ${vs.size} |\n`;}
}
console.log(out);fs.writeFileSync('/tmp/t1788/an/an86f.res.json',JSON.stringify(RES));

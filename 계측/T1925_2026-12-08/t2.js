// 새 판(obs25) 표 ② · ③ · (0 된 마을이 있으면) 표 ① 새 칸
const fs=require('fs'); const [tag,f,dir]=process.argv.slice(2);
const j=JSON.parse(fs.readFileSync(f)); const s=JSON.parse(fs.readFileSync(dir+'/sbc-1020.json'));
const nm=j.names; const by=new Map(); for(const r of j.V){ by.set(r[0]*100+r[1], r); }
const g=(d,i)=>by.get(d*100+i);
const last=s.rows[s.rows.length-1]; const fd=JSON.parse(fs.readFileSync(dir+'/sbc-1020.fd-deaths.json')).fdDeadTot;
const D=Math.max(...j.V.map(r=>r[0]));
let em=0; for(let i=0;i<nm.length;i++){ const r=g(D,i); if(r&&r.length>10) em+=r[10]; }
const pop=last[1].reduce((a,b)=>a+b,0), empty=last[1].filter(x=>x===0).length;
const at=(n)=>{const i=nm.indexOf(n); return last[1][s.names.indexOf(n)];};
console.log(`## ${tag}: 날 ${last[0]} 사람 ${pop} · 굶어 죽음 ${fd} · 빈 마을 ${empty} · 떠남 누계(관찰기 날 ${D}) ${em} · 농촌10 ${at('농촌10')} · 농촌18 ${at('농촌18')} · 농촌14 ${at('농촌14')}`);
console.log(`빈 마을: ${s.names.filter((n,k)=>last[1][k]===0).join(' · ')||'없음'}`);
// 표 ③
console.log('\n| 마을 | 날 400 사람 · 농부 | 농부 1인 FE(날 60–259) | 제 밭이 먹이는 수(농부 × 1인 FE · 날 300–399 평균) | 선 수 ÷ 밭이 먹이는 수 | 든 ÷ 먹은(날 300–399) | 들여옴 몫 | 밭 칸(_crop) 날 400 |'); console.log('|---|---|---|---|---|---|---|---|');
for (const n of ['농촌9','농촌10','농촌14','농촌15','농촌18','농촌20']) { const i=nm.indexOf(n);
  let P=0,F=0; for(let d=60;d<=259;d++){const r=g(d,i); if(r&&r.length>3&&r[3]){P+=r[5];F+=r[3];}} const pf=F?P/F:0;
  let pr=0,ea=0,fa=0,N=0,k=0; for(let d=300;d<=399;d++){const r=g(d,i); if(!r||r.length<4)continue; pr+=r[5];ea+=r[6];fa+=r[3];N+=r[2];k++;}
  const r4=g(D,i)||[]; const feed=k?(fa/k)*pf:0;
  console.log(`| ${n} | ${r4[2]??0} · ${r4[3]??0} | ${pf.toFixed(2)} | ${feed.toFixed(1)} | ${feed?((N/k)/feed).toFixed(2):'—'} | ${ea?(pr/ea).toFixed(2):'—'} | ${ea?(100*(1-pr/ea)).toFixed(0)+' %':'—'} | ${r4[13]?r4[13][4]:'—'} |`); }
// 0 된 마을 → 표 ①
for (let i=0;i<nm.length;i++){ let z=null; for(let d=1;d<=D;d++){const r=g(d,i); if(r&&r[2]===0&&d>30){z=d;break;}} if(z==null)continue; const n=nm[i];
  let pk=120; for(let d=120; d<z; d++){ const a=g(d,i),b=g(pk,i); if(a&&b&&a[2]>=b[2]) pk=d; }
  console.log(`\n**${tag} · ${n}** (꼭대기 날 ${pk} 사람 ${g(pk,i)[2]} · 0 된 날 ${z})\n`);
  console.log('| 덩이 | 사람 | 출생 | 들어옴 | 굶어 죽음 | 다른 죽음 | 떠남(하루 최대 · 날 · 그날 못 먹은 입) | 농부 평균 · 0 인 날 | 밭 칸 | 든 ÷ 먹은 FE | 한 사람 먹은 FE |'); console.log('|---|---|---|---|---|---|---|---|---|---|---|');
  let T={br:0,ar:0,fd:0,od:0,em:0}; const st=Math.min(180,pk);
  for(let a=st;a<z;a+=10){ const b=Math.min(a+10,z); const A=g(a-1,i); const B=g(b,i)||[b,i,0];
    let br=0,ar=0,mx=0,md=null,mm=null,fa=0,fa0=0,pr=0,ea=0,nn=0,cc=null,n=0,dd=0;
    for(let d=a;d<=b;d++){ const p=g(d-1,i), q=g(d,i); if(!q||q.length<14){continue;} br+=q[13][2]; ar+=q[13][3]; const e=q[10]-p[10]; if(e>mx){mx=e;md=d;mm=q[13][5]!=null?(q[13][5]).toFixed(1):'—';} fa+=q[3]; if(q[3]===0)fa0++; pr+=q[5]; ea+=q[6]; nn+=q[2]; cc=q[13][4]; n++; }
    const fdv=(B[9]||(A&&A[9])||0)-(A[9]||0), dead=((B[13]||[])[0]??A[13][0])-A[13][0], emv=(B[10]??A[10])-A[10];
    T.br+=br;T.ar+=ar;T.fd+=fdv;T.od+=dead-fdv;T.em+=emv;
    console.log(`| ${a}–${b} | ${A[2]} → ${B[2]} | ${br} | ${ar} | ${fdv} | ${dead-fdv} | ${emv} (${mx} · ${md??'—'} · ${mm??'—'}) | ${n?(fa/n).toFixed(1):'—'} · ${fa0} | ${cc??'—'} | ${ea?(pr/ea).toFixed(2):'—'} | ${nn?(ea/nn).toFixed(2):'—'} |`); }
  console.log(`| 합 | | ${T.br} | ${T.ar} | ${T.fd} | ${T.od} | ${T.em} | | | | |`); }

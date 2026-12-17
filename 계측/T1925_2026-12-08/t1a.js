// 표 ① — 옛 판(obs92 줄 + sbc rows 의 _deadTot) · 마을이 0 이 되기까지 열흘 덩이
const fs=require('fs');
const runs=[['T1892 켬(=T1909 켬 1020)','/home/user/t1892/on.json','/tmp/sbc-0jBOZX'],['T1892 가짜 통나무','/home/user/t1892/fw.json','/tmp/sbc-Cr4uLm'],['T1892 가짜 쌀','/home/user/t1892/fr.json','/tmp/sbc-go7BmJ']];
const out=[]; const sum=[];
for (const [tag,f,dir] of runs) { const j=JSON.parse(fs.readFileSync(f)); const s=JSON.parse(fs.readFileSync(dir+'/sbc-1020.json'));
  const sd=new Map(s.rows.map(r=>[r[0],r]));
  for (const nm of ['농촌10','농촌18','농촌14']) { const i=j.names.indexOf(nm); const R=new Map(); for(const r of j.rows) if(r[1]===i) R.set(r[0],r);
    let z=null; for (let d=1; d<=400; d++){ const r=R.get(d); if(r&&r[2]===0){z=d;break;} } if(z==null) continue;
    const g=(d)=>{const r=R.get(d); let q; return {N:r?r[2]:0, fe:r?r[3]:0, fd:r?r[4]:0, em:r?r[8]:0, fa:r&&r[12]?r[12][1]:0, dead:(q=sd.get(d))?q[3][s.names.indexOf(nm)]:0};};
    // 시작 = 사람이 가장 많던 날(날 120 뒤) 또는 180 중 이른 쪽
    let pk=120; for(let d=120; d<z; d++) if(g(d).N>=g(pk).N) pk=d; const st=Math.min(180, pk);
    out.push(`\n**${tag} · ${nm}** (꼭대기 날 ${pk} 사람 ${g(pk).N} · 0 된 날 ${z})\n`);
    out.push('| 덩이 | 사람 처음 → 끝 | 출생+들어옴 | 굶어 죽음 | 다른 죽음 | 떠남(하루 최대 · 날) | 농부 평균 · 0 인 날 | 식량 환산/사람 평균 |'); out.push('|---|---|---|---|---|---|---|---|');
    let T={inn:0,fd:0,od:0,em:0,fa0:0}; let below=null;
    for (let a=st; a<z; a+=10) { const b=Math.min(a+10,z); const A=g(a-1),B=g(b); let mx=0,md=null,fa=0,fa0=0,fe=0,n=0;
      for(let d=a; d<=b; d++){ const p=g(d-1),q=g(d); const e=q.em-p.em; if(e>mx){mx=e;md=d;} if(d<b||b===z){} fa+=q.fa; if(q.fa===0&&q.N>0)fa0++; fe+=q.fe; n++;
        if(below==null && p.N>=12 && q.N<12) below={d, N0:p.N, N1:q.N, em:e, fd:q.fd-p.fd, od:(q.dead-p.dead)-(q.fd-p.fd)}; }
      const fd=B.fd-A.fd, dead=B.dead-A.dead, em=B.em-A.em, inn=(B.N-A.N)+em+dead;
      T.inn+=inn;T.fd+=fd;T.od+=dead-fd;T.em+=em;T.fa0+=fa0;
      out.push(`| ${a}–${b} | ${A.N} → ${B.N} | ${inn} | ${fd} | ${dead-fd} | ${em} (${mx} · ${md??'—'}) | ${(fa/n).toFixed(1)} · ${fa0} | ${(fe/n).toFixed(1)} |`); }
    const P=g(st-1).N, gone=P+T.inn; out.push(`| 합 | ${P} → 0 | ${T.inn} | ${T.fd} | ${T.od} | ${T.em} | 0 인 날 ${T.fa0} | |`);
    out.push(`\n나간 사람 ${gone} 가운데 굶어 죽음 ${(100*T.fd/gone).toFixed(0)} % · 떠남 ${(100*T.em/gone).toFixed(0)} % · 다른 죽음 ${(100*T.od/gone).toFixed(0)} %. 12 밑으로 내린 날: ${below?`날 ${below.d}(${below.N0} → ${below.N1} · 그날 떠남 ${below.em} · 굶어 죽음 ${below.fd} · 다른 죽음 ${below.od})`:'—'}`);
    sum.push([tag,nm,pk,g(pk).N,z,gone,T.fd,T.em,T.od,T.fa0,below]);
  } }
fs.writeFileSync('/home/user/t1925/t1a.md', out.join('\n')+'\n'); fs.writeFileSync('/home/user/t1925/t1a.json', JSON.stringify(sum));
console.log(sum.map(x=>JSON.stringify(x)).join('\n'));

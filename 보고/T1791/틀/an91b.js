// 덧붙임: 해 1 ㉲ 끔 — 나무 > 30날치 · 굶는 사람 있음 · 들여온 식량 ≥ 먹을 것 20 % 인 마을-날(T1788 표 ㉮ "20 % 넘음" 129 · 119)
const fs=require('fs');const Y='/tmp/t1791/y/';
const FOOD=new Set(['food','wheat','rice','meat','fish','barley','millet','beans','cooked_food','fruit','nuts','shellfish','seaweed']);
const STAPLE=new Set(['food','fish','meat','cooked_food']);
const f=(x,d=0)=>x==null||!isFinite(x)?'—':(+x).toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d});
const pc=(a,b)=>b>0?f(100*a/b,1)+' %':'—';
const med=a=>{const b=a.filter(x=>x!=null&&isFinite(x)).sort((p,q)=>p-q);return b.length?b[Math.floor(b.length/2)]:null;};
const sumF=(t,S)=>{let s=0;if(t)for(const r in t)if(S.has(r))s+=t[r];return s;};
let out='';const R={};
for(const seed of ['1020','7']){const P=Y+'b'+seed+'off.jsonl';
 const DV=JSON.parse(fs.readFileSync(P+'.dv.json')),CW=JSON.parse(fs.readFileSync(P+'.cw.json')),FD=JSON.parse(fs.readFileSync(P+'.fd.json'));
 const cw={},dv={},fd={};for(const r of CW)cw[r[0]+'|'+r[1]]=r;for(const r of DV)dv[r[0]+'|'+r[1]]=r;for(const r of FD)fd[r[0]+'|'+r[1]]=r;
 const rows=[];for(const r of DV){if(!(r[4]>0&&r[10]!=null&&r[10]>30))continue;const x=cw[r[0]+'|'+r[1]];const tag=x?x[9]:{};const n=r[2];
  const fin=sumF(tag.vimp,FOOD)+sumF(tag.home,FOOD);if(!(n>0&&fin/n>=0.2))continue;rows.push({r,fin,st:sumF(tag.vimp,STAPLE)+sumF(tag.home,STAPLE),n});}
 const C={late:0,debt:0,short:0,other:0};const fds=[],fdS=[],ndays=[],stShare=[],fdsN=[],gr=[];let nd0=0;
 for(const o of rows){const r=o.r,k0=r[0]+'|'+r[1],k1=(r[0]+1)+'|'+r[1];const f0=fd[k0],d1=dv[k1],f1=fd[k1];
  stShare.push(o.fin>0?o.st/o.fin:null);gr.push(r[6]);
  if(f0){fds.push(f0[4]);fdsN.push(f0[3]);}
  // 며칠 더 굶는 사람이 남았나
  let k=0;while(dv[(r[0]+1+k)+'|'+r[1]]&&dv[(r[0]+1+k)+'|'+r[1]][4]>0)k++;ndays.push(k);
  if(!d1||!(d1[4]>0)){C.late++;continue;}
  if(f1&&f1[7]<=0.05){C.debt++;fdS.push(f1[7]);continue;}
  if(f1&&f1[7]>0.05){C.short++;fdS.push(f1[7]);continue;}
  C.other++;}
 R[seed]={n:rows.length,C,fdMin:med(fds),nSt:med(fdsN),ndays:med(ndays),stShare:med(stShare),gr:med(gr)};
 out+=`\n### 시드 ${seed} — ㉲ 해 1 · 들여온 식량 ≥ 먹을 것 20 % 인데 굶는 사람이 있는 나무 쥔 마을-날 ${rows.length}\n\n`+
 `| 까닭 | 마을-날 | 몫 |\n|---|---|---|\n`+
 `| 늦게 닿음(다음 날 굶는 사람 0) | ${C.late} | ${pc(C.late,rows.length)} |\n`+
 `| 빚이 쌓인 사람(다음 날 그 사람들이 제 몫을 다 먹고도 빚 > 14날이라 여전히 굶음으로 셈) | ${C.debt} | ${pc(C.debt,rows.length)} |\n`+
 `| 그래도 모자람(다음 날 끼니에서도 못 먹은 몫 > 0.05) | ${C.short} | ${pc(C.short,rows.length)} |\n`+
 `| 그 밖 | ${C.other} | ${pc(C.other,rows.length)} |\n\n`+
 `- 들여온 짐이 닿은 때: 모두 그날 끼니 **뒤**(랩 하루 차례 = 마을 틱(끼니) → 교역 → 캐러밴 정산 · \`tickWorldV2\`) — 그날 굶는 사람 수는 들여온 것을 아직 못 먹은 채 셈.\n`+
 `- 들여온 먹을 것 가운데 주식 넷(food · fish · meat · cooked_food) 몫 가운데 ${f(100*R[seed].stShare,1)} % · 그날 끝 곳간 식량 날치 가운데 ${f(R[seed].gr,1)}.\n`+
 `- 그날 굶는 사람 수 가운데 ${f(R[seed].nSt)} · 그 사람들의 가장 작은 빚 가운데 ${f(R[seed].fdMin,1)}날(굶음 문턱 14날 · 하루 갚기 상한 0.65날) · 굶는 사람이 남은 날 수(다음 날부터) 가운데 ${f(R[seed].ndays)}.\n`;}
fs.writeFileSync('/tmp/t1791/an/an91b.md',out);console.log(out);

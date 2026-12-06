// T1682 덧붙임 표 — node t1682tab.js <판 폴더> <팔>  (읽기만 · 새 판 0)
// 입력: t1655-<팔>-1020.json · .days79.jsonl · t1682-<팔>-1020.clear.jsonl
const fs=require('fs'),path=require('path'),Crops=require('/home/user/Mini/server/crops');
const dir=process.argv[2], ARM=process.argv[3];
const R=JSON.parse(fs.readFileSync(path.join(dir,'t1655-'+ARM+'-1020.json')));
const DAYS=fs.readFileSync(path.join(dir,'t1655-'+ARM+'-1020.days79.jsonl'),'utf8').trim().split('\n').map(JSON.parse);
const CL=fs.readFileSync(path.join(dir,'t1682-'+ARM+'-1020.clear.jsonl'),'utf8').trim().split('\n').map(JSON.parse);
const f=(x,d=0)=>(x==null||!isFinite(x))?'-':(+x).toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d});
const med=a=>{a=a.filter(x=>x!=null&&isFinite(x)).sort((x,y)=>x-y);return a.length?a[Math.floor((a.length-1)/2)]:NaN;};
const last=R.lastDay, vids=Object.keys(R.ser).map(Number).sort((a,b)=>a-b);
const byDay={};for(const o of DAYS){byDay[o.day]={};for(const r of o.v)byDay[o.day][r[0]]=r;}
const serAt=(v,d)=>{let x=null;for(const r of R.ser[v]){if(r[0]<=d)x=r;else break;}return x;};
const out=[];const P=s=>out.push(s);
P(`# T1682 덧붙임 표 — 팔 ${ARM} · 마지막 날 ${last} · 마을 ${vids.length}`);
// 1. 사람당 갈아 둔 칸 · 심은 칸 · 농부 몸당
const sows=[];for(const k in R.cells){const vid=+k.split(':')[0];for(const s of R.cells[k].seq)if(s[3]==='s')sows.push({vid,day:s[0]});}
P(`\n## 1. 넓이 (심는 철 날 30 ~ 117 · 날 120 에서 잼 — T1681 표 2 와 같은 자)`);
{ let pop=0,fsz=0,pl=0,bpk=0,bm=0;const per=[],perT=[];
  for(const v of vids){const r=byDay[120]&&byDay[120][v];if(!r)continue;let pk=0,bs=0,n=0;for(let d=30;d<=117;d++){const x=byDay[d]&&byDay[d][v];if(x){bs+=x[4];n++;if(x[4]>pk)pk=x[4];}}
    const p=sows.filter(s=>s.vid===v&&s.day<=117).length;pop+=r[11];fsz+=r[18];pl+=p;bpk+=pk;bm+=n?bs/n:0;if(r[11]>0){per.push(p/r[11]);perT.push(r[18]/r[11]);}}
  P(`| 사람(날 120) | 갈아 둔 칸 | 사람당 갈아 둔 칸(마을 가운데) | 심은 칸 | 사람당 심은 칸(마을 가운데) · 고증 16.4 | 농부 몸 최대 합 | 몸(최대)당 심은 | 몸(날 평균)당 심은 |`);P('|---:|---:|---:|---:|---:|---:|---:|---:|');
  P(`| ${f(pop)} | ${f(fsz)} | ${f(fsz/pop,1)} (${f(med(perT),1)}) | ${f(pl)} | **${f(pl/pop,1)}** (${f(med(per),1)}) | ${f(bpk)} | ${f(pl/bpk,1)} | ${f(pl/bm,1)} |`);
  // 한 해 둘째 철(날 213 ~ 274 심음 — 겨울 곡식)
  P(`\n둘째 심는 철(날 213 ~ 274) 심은 칸 ${f(sows.filter(s=>s.day>=213&&s.day<=274).length)} · 날 365 갈아 둔 칸 ${f(vids.reduce((s,v)=>s+((byDay[365]&&byDay[365][v])?byDay[365][v][18]:0),0))} · 끝 날 ${f(vids.reduce((s,v)=>s+((byDay[last]&&byDay[last][v])?byDay[last][v][18]:0),0))}`);
}
// 2. 인구 · 곳간 · 굶어 죽음 · 떠남 · 빈 마을 (날 30 · 120 · 210 · 300 · 399)
P(`\n## 2. 날마다 (마을 합 · rec.ser 누계)`);
P(`| 날 | 인구 | 곳간 fe ÷ 인구(날치) | 굶어 죽음(누계) | 떠남(누계) | 출생(누계) | 빈 마을 |`);P('|---:|---:|---:|---:|---:|---:|---:|');
for(const d of [30,120,210,300,399,last].filter((x,i,a)=>x<=last&&a.indexOf(x)===i)){let pop=0,fe=0,st=0,lv=0,b=0,em=0;for(const v of vids){const r=serAt(v,d);if(!r)continue;const alive=r[0]>=d?r[1]:0;pop+=alive;fe+=r[0]>=d?r[3]:0;st+=r[5];lv+=r[7];b+=r[8];if(alive===0)em++;}
  P(`| ${d} | ${f(pop)} | ${f(pop?fe/pop:NaN,1)} | ${f(st)} | ${f(lv)} | ${f(b)} | ${em} |`);}
// 3. 출생 문 몫 < 0.5 첫 날 ↔ 첫 굶음 날
P(`\n## 3. 출생 문 몫(곳간 ÷ 문턱 곳간 · T1306) 이 0.5 밑으로 처음 내린 날 ↔ 첫 굶어 죽음 날 (마을마다)`);
P(`몫 = 곳간 fe ÷ ((인구 + 1) × 문 날 수) — 문 날 수는 관찰기가 그날 읽은 \`t1297NeedDays\`(days79 문 줄) · 인구는 econ 명부(문이 읽는 \`_homeN\` 대신 — 근사).`);
const rows3=[];
for(const v of vids){let half=null,first=null;const a=R.ser[v];for(let i=1;i<a.length;i++)if(a[i][5]>a[i-1][5]){first=a[i][0];break;}
  for(const o of DAYS){const r=byDay[o.day][v];if(!r)continue;const g=(r[16]||[]).find(x=>x[0]==='1297');if(!g)continue;const need=(r[11]+1)*g[1];if(need>0&&r[12]/need<0.5){half=o.day;break;}}
  rows3.push({v,half,first});}
const st=rows3.filter(x=>x.first!=null);
P(`굶어 죽음이 난 마을 ${st.length} / ${vids.length} · 그 가운데 몫 < 0.5 가 첫 굶음보다 앞 ${st.filter(x=>x.half!=null&&x.half<x.first).length} · 같은 날 ${st.filter(x=>x.half===x.first).length} · 뒤 또는 없음 ${st.filter(x=>x.half==null||x.half>x.first).length} · 앞선 날 수 가운데 ${f(med(st.filter(x=>x.half!=null&&x.half<x.first).map(x=>x.first-x.half)))} · 굶음 없는 마을 가운데 몫 < 0.5 가 선 곳 ${rows3.filter(x=>x.first==null&&x.half!=null).length}`);
P(`| 마을 | 몫 < 0.5 첫 날 | 첫 굶음 날 |`);P('|---:|---:|---:|');for(const x of rows3)P(`| ${x.v} | ${x.half==null?'-':x.half} | ${x.first==null?'-':x.first} |`);
// 4. 농부 몸 0 마을-날
P(`\n## 4. 농부 몸 0 인 마을-날 (날 30 ~ 끝)`);
{let all=0,z=0,zR=0,zRc=0,vs=new Set();for(const o of DAYS){if(o.day<30)continue;for(const r of o.v){if(r[11]<=0)continue;all++;if(r[4]===0){z++;if(r[2]>0){zR++;zRc+=r[2];vs.add(r[0]);}}}}
 P(`사람이 있는 마을-날 ${f(all)} 가운데 몸 농부 0 ${f(z)} · 그 가운데 익은 채 선 칸이 있는 날 ${f(zR)}(칸-날 ${f(zRc)} · 마을 ${vs.size}곳 — T1679 의 1,282 와 같은 자)`);}
// 5. 익고 10날 넘게 기다린 칸 · kg 손해
P(`\n## 5. 익고 10날 넘게 기다린 칸과 kg 손해`);
P(`칸 kg 기대 = 그 칸의 한 번 수확 기대(\`cellKgAt\` · q = 1) · 거둔 kg = 손에 든 kg(q 곱함). 손해 = 기대 − 거둔. 코드에서 익은 뒤에는 \`cropDayTick\` 이 바로 돌아가 q 가 안 깎인다(익은 칸은 기다려도 kg 이 안 준다) — 손해는 익기 전 돌봄(김매기 · 물대기 늦음 \`L_QW\` · 병충해 \`L_QP\`)에서 온 것이다.`);
{const H=R.t79.h;const g={w:{n:0,ck:0,kg:0},s:{n:0,ck:0,kg:0}};for(const h of H){if(h[4]==null||h[8]==null)continue;const w=h[5]-h[4]>10?'w':'s';g[w].n++;g[w].ck+=h[8];g[w].kg+=h[7];}
 P(`| 묶음 | 칸 | 기대 kg | 거둔 kg | 손해 kg | 손해 몫 | 칸당 손해 kg |`);P('|---|---:|---:|---:|---:|---:|---:|');
 for(const [k,nm] of [['w','익고 > 10날 기다림'],['s','≤ 10날']]){const x=g[k];P(`| ${nm} | ${f(x.n)} | ${f(x.ck)} | ${f(x.kg)} | ${f(x.ck-x.kg)} | ${x.ck?f(100*(x.ck-x.kg)/x.ck,1)+' %':'-'} | ${x.n?f((x.ck-x.kg)/x.n,2):'-'} |`);}
 const SE=R.t79.standEnd||[];let un=0,unKg=0;for(const s of SE)if(s[5]){un++;unKg+=s[6];}P(`끝에 익은 채 못 거둔 칸 ${f(un)} · 그 기대 kg ${f(unKg)}`);}
// 6. 농부 몸 하루 일(건/몸-날): 심는 철 30~117 · 거둠 철 213~300
P(`\n## 6. 농부 몸 하루 일 (몸 농부가 있는 마을-날 · 건 ÷ 몸)`);
P(`| 철 | 마을-날 | 심음 | 거둠 | 김 | 물 | 방제 | 그 밖 | 합 건/몸-날 |`);P('|---|---:|---:|---:|---:|---:|---:|---:|---:|');
for(const [nm,d0,d1] of [['심는 철 30~117',30,117],['거둠 철 213~300',213,300]]){let n=0,b=0,s=[0,0,0,0,0,0];for(const o of DAYS){if(o.day<d0||o.day>d1)continue;for(const r of o.v){if(r[4]>0){n++;b+=r[4];s[0]+=r[6];s[1]+=r[5];s[2]+=r[7];s[3]+=r[8];s[4]+=r[9];s[5]+=r[10];}}}
 P(`| ${nm} | ${f(n)} | ${f(s[0]/b,2)} | ${f(s[1]/b,2)} | ${f(s[2]/b,2)} | ${f(s[3]/b,2)} | ${f(s[4]/b,2)} | ${f(s[5]/b,2)} | ${f(s.reduce((a,c)=>a+c,0)/b,2)} |`);}
// 7. T1560 이 개간을 멈춘 자리에서 읽은 값
P(`\n## 7. T1560 개간 고름 — 마을이 개간을 멈춘 자리에서 읽은 값`);
P(`v_c = 새 칸 값(농부 하루 개간 칸 ÷ 한 해 날 × 먹을 것 몫 gF × 손 몫 gH · T1606) · v_f = 밭일 값(부르는 칸 ÷ 농부 ∧ 하루 처리 칸 × L_QW). v_c > v_f 일 때 개간. gH = max(0, 1 − 밭 칸 ÷ (econ 농부 × 16)) · gF = max(0, 1 − 곳간 ÷ (사람 × 120)). 멈춘 자리 = 그 마을 마지막 개간 날(끝 7날 전) 다음 기록 날의 끝 값.`);
const cv={};for(const o of CL)for(const r of o.rows){(cv[r[0]]||(cv[r[0]]=[])).push([o.day,r[1],r[2],r[3],r[4],r[5]]);}
let tot=0,totC=0;for(const v in cv)for(const x of cv[v]){tot+=x[1];totC+=x[2];}
P(`고름 ${f(tot)} · 개간 ${f(totC)} (${f(100*totC/tot,2)} %)`);
const stops=[];
for(const v of vids){const a=cv[v]||[];let lastC=null;for(const x of a)if(x[2]>0)lastC=x[0];const stopD=(lastC!=null&&lastC<last-7)?lastC:null;
  const x=stopD==null?null:a.find(y=>y[0]>stopD);const r=x&&x[5];stops.push({v,stopD,lastC,at:x&&x[0],n:a.reduce((s,y)=>s+y[1],0),c:a.reduce((s,y)=>s+y[2],0),r,why:r?(r.gH<=0?'손 몫 0':r.gF<=0?'먹을 것 몫 0':'v_f ≥ v_c'):(stopD!=null?'그 뒤 고름 없음(몸 0)':null)});}
const W=stops.filter(x=>x.stopD!=null);
P(`끝 7날 전에 개간을 멈춘 마을 ${W.length} / ${vids.length} · 그 자리 까닭: 손 몫 0 ${W.filter(x=>x.why==='손 몫 0').length} · 먹을 것 몫 0 ${W.filter(x=>x.why==='먹을 것 몫 0').length} · 밭일 값이 큼 ${W.filter(x=>x.why==='v_f ≥ v_c').length} · 그 뒤 고름 없음 ${W.filter(x=>x.why&&x.why.startsWith('그 뒤')).length}`);
P(`| 마을 | 마지막 개간 날 | 읽은 날 | 고름 · 개간(판 전체) | v_c | v_f | gF | gH | 부르는 칸 · 농부 F | 밭 칸 · F×16 | 사람 · 사람당 칸 | 까닭 |`);P('|---:|---:|---:|---|---:|---:|---:|---:|---|---|---|---|');
const pick=W.filter(x=>x.r).sort((a,b)=>a.stopD-b.stopD);const five=[pick[0],pick[Math.floor(pick.length/4)],pick[Math.floor(pick.length/2)],pick[Math.floor(3*pick.length/4)],pick[pick.length-1]].filter((x,i,a)=>x&&a.indexOf(x)===i);
for(const x of (process.env.ALL?pick:five)){const r=x.r||{};P(`| ${x.v} | ${x.stopD} | ${x.at} | ${f(x.n)} · ${f(x.c)} | ${f(r.vC,5)} | ${f(r.vF,5)} | ${f(r.gF,3)} | ${f(r.gH,3)} | ${r.call} · ${r.F} | ${r.S} · ${r.F*16} | ${r.pop} · ${r.pop?f(r.S/r.pop,1):'-'} | ${x.why} |`);}
const nonStop=stops.filter(x=>x.stopD==null);P(`\n끝까지 개간한(또는 개간 0) 마을 ${nonStop.length}: ${nonStop.map(x=>x.v+'(개간 '+x.c+')').join(' ')}`);
// 끝 날 값 · 사람당 칸 분포
{const lastRows=CL[CL.length-1].rows;const a=lastRows.map(r=>r[5]).filter(Boolean);P(`\n끝 날(${CL[CL.length-1].day}) 마을 끝 값 가운데: v_c ${f(med(a.map(r=>r.vC)),5)} · v_f ${f(med(a.map(r=>r.vF)),5)} · gF ${f(med(a.map(r=>r.gF)),3)} · gH ${f(med(a.map(r=>r.gH)),3)} · 사람당 밭 칸 ${f(med(a.filter(r=>r.pop).map(r=>r.S/r.pop)),1)} · gH = 0 인 마을 ${a.filter(r=>r.gH<=0).length} · gF = 0 인 마을 ${a.filter(r=>r.gF<=0).length}`);}
console.log(out.join('\n'));

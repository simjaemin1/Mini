// T1683 표 가 — 일구기가 멎은 마을의 넓이 상한 후보 (T1682 ㉠ 원자료 + 코드 상수 · 새 판 0)
// ⓐ 지금 = econ 농부 × 16(_landNeed 12 ÷ T1388_FARMER_SHARE 0.75)
// ⓑ 빡빡한 철 = 철 창 날 수 × 몸 하루 일 분(_t1221DayS · capInfo.per) × 농부 수 ÷ 그 철 칸당 분(_T1221_HA_H × 칸 ha × 60)
//    심는 철: 창 = 그 밭 갈래(논 · 밭)에 여름 작물(청동기 묶음 · 겨울 작물 · 박 뺌)을 심을 수 있는 날(crops.sowableMonth) · 칸당 = 갈이 300 + 파종 80 h/ha
//    거둠 철: 창 = 그 창에 심은 작물이 익는 날(crops.readyDay)의 첫 ~ 끝 · 칸당 = 수확 210 + 탈곡 75 h/ha
//    농부 수 셋: econ 농부 F · 농부 몸(그날 days79) · 사람 × 0.75
const fs=require('fs'),zlib=require('zlib'),path=require('path');
const C=require('/home/user/Mini/server/crops');
const dir=process.argv[2], ARM=process.argv[3]||'a';
const gz=f=>{const p=path.join(dir,f);return fs.existsSync(p)?fs.readFileSync(p):zlib.gunzipSync(fs.readFileSync(p+'.gz'));};
const R=JSON.parse(gz('t1655-'+ARM+'-1020.json'));
const DAYS=gz('t1655-'+ARM+'-1020.days79.jsonl').toString().trim().split('\n').map(JSON.parse);
const CL=gz('t1682-'+ARM+'-1020.clear.jsonl').toString().trim().split('\n').map(JSON.parse);
const byDay={};for(const o of DAYS){byDay[o.day]={};for(const r of o.v)byDay[o.day][r[0]]=r;}
const f=(x,d=0)=>(x==null||!isFinite(x))?'-':(+x).toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d});
const med=a=>{a=a.filter(x=>x!=null&&isFinite(x)).sort((x,y)=>x-y);return a.length?a[Math.floor((a.length-1)/2)]:NaN;};
const PER=R.capInfo.per, HA=C.FIELD_CELL_M2/10000, B=C.T1201_BRONZE_SET;
const SOWC=(300+80)*HA*60, HVC=(210+75)*HA*60;
const win={};for(const fld of ['밭','논']){let n=0,r0=1e9,r1=-1e9;for(let d=1;d<=365;d++){const c=C.sowableMonth(fld,C.monthOf(d)).filter(id=>B.has(id)&&!C.isWinterCrop(id)&&id!=='gourd');if(!c.length)continue;n++;for(const id of c){const r=C.readyDay(id,d);if(r!=null){r0=Math.min(r0,r);r1=Math.max(r1,r);}}}win[fld]={sow:n,hv:r1-r0+1};}
const capF=fld=>({sow:win[fld].sow*PER/SOWC,hv:win[fld].hv*PER/HVC});
const out=[];const P=s=>out.push(s);
P(`코드 값: 몸 하루 일 ${PER}분(\`_t1221DayS\`) · 칸 ${C.FIELD_CELL_M2} m² = ${HA} ha · 심는 철 칸당 ${SOWC}분 · 거둠 철 칸당 ${HVC}분(\`_t1243HarvH\` 는 칸 소출에 따라 다름 — 기본 식) · 창: 밭 심기 ${win['밭'].sow}날 · 거둠 ${win['밭'].hv}날 / 논 심기 ${win['논'].sow}날 · 거둠 ${win['논'].hv}날`);
P(`농부 한 사람 감당 칸(철마다): 밭 심기 ${f(capF('밭').sow,1)} · 거둠 ${f(capF('밭').hv,1)} / 논 심기 ${f(capF('논').sow,1)} · 거둠 ${f(capF('논').hv,1)} — 묶는 철 = 심기(논이 더 빡빡) · 지금 식 16`);
// 마을 논 몫: 그 마을 칸 가운데 벼를 심은 적 있는 칸 몫(논 칸 표시가 원자료에 없어 근사)
const paddy={};for(const k in R.cells){const v=k.split(':')[0];const o=paddy[v]||(paddy[v]={n:0,p:0});o.n++;if(R.cells[k].seq.some(s=>s[1]==='rice'))o.p++;}
const cv={};for(const o of CL)for(const r of o.rows){(cv[r[0]]||(cv[r[0]]=[])).push([o.day,r[2],r[5]]);}
const last=R.lastDay;const rows=[];
for(const v in cv){const a=cv[v];let lastC=null;for(const x of a)if(x[1]>0)lastC=x[0];if(lastC==null||lastC>=last-7)continue;const x=a.find(y=>y[0]>lastC);if(!x||!x[2])continue;const r=x[2];
  const bodies=(byDay[x[0]]&&byDay[x[0]][v])?byDay[x[0]][v][4]:null;const pf=paddy[v]?paddy[v].p/paddy[v].n:0;
  const per=pf*capF('논').sow+(1-pf)*capF('밭').sow, perH=pf*capF('논').hv+(1-pf)*capF('밭').hv;   // 농부 하나 감당 칸(마을 논 몫 무게) · 심기 철이 묶음
  const bind=per<=perH?'심기':'거둠', cap=Math.min(per,perH);
  rows.push({v:+v,day:x[0],S:r.S,pop:r.pop,F:r.F,b:bodies,pf,a:r.F*16,bF:cap*r.F,bB:bodies==null?null:cap*bodies,bP:cap*r.pop*0.75,bind});}
rows.sort((a,b)=>a.v-b.v);
P(`\n일구기가 멎은 마을 ${rows.length}곳(마지막 개간 날 다음 기록 날 · T1682 표 3-1 과 같은 자리)`);
P('| 마을 | 날 | 밭 칸 S | 사람 | econ 농부 F | 농부 몸 | 논 몫 | ⓐ F×16 | ⓑ F | ⓑ 몸 | ⓑ 사람×0.75 | 묶는 철 |');P('|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|');
for(const x of rows)P(`| ${x.v} | ${x.day} | ${x.S} | ${x.pop} | ${x.F} | ${x.b==null?'-':x.b} | ${f(x.pf*100,0)} % | ${x.a} | ${f(x.bF)} | ${f(x.bB)} | ${f(x.bP)} | ${x.bind} |`);
const sum=k=>rows.reduce((s,x)=>s+(x[k]||0),0);
P(`\n합(${rows.length}곳)`);
P('| 후보 | 상한 칸 | 상한 ÷ 지금 밭 칸 | 상한에서 사람당 칸(합 · 마을 가운데) · 고증 16.4 |');P('|---|---:|---:|---|');
for(const [k,nm] of [['a','ⓐ econ 농부 × 16(지금)'],['bF','ⓑ 빡빡한 철 · econ 농부'],['bB','ⓑ 빡빡한 철 · 농부 몸'],['bP','ⓑ 빡빡한 철 · 사람 × 0.75']])
  P(`| ${nm} | ${f(sum(k))} | ${f(sum(k)/sum('S'),2)} | ${f(sum(k)/sum('pop'),1)} · ${f(med(rows.map(x=>x[k]/x.pop)),1)} |`);
P(`지금 밭 칸 ${f(sum('S'))} · 사람 ${f(sum('pop'))} · 사람당 ${f(sum('S')/sum('pop'),1)} · econ 농부 ${f(sum('F'))} · 농부 몸 ${f(sum('b'))} · 몸 = F 인 마을 ${rows.filter(x=>x.b===x.F).length}/${rows.length}`);
console.log(out.join('\n'));

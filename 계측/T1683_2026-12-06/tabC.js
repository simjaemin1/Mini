// T1683 표 다 — 날 301 ~ 360 겨울 굶음: 비워진 마을 ↔ 남은 마을 (T1682 ㉠ 원자료 · 새 판 0 · 고치지 않음)
const fs=require('fs'),zlib=require('zlib'),path=require('path');
const dir=process.argv[2], ARM=process.argv[3]||'a', D0=301, D1=+(process.argv[4]||399);
const gz=f=>{const p=path.join(dir,f);return fs.existsSync(p)?fs.readFileSync(p):zlib.gunzipSync(fs.readFileSync(p+'.gz'));};
const R=JSON.parse(gz('t1655-'+ARM+'-1020.json'));
const DAYS=gz('t1655-'+ARM+'-1020.days79.jsonl').toString().trim().split('\n').map(JSON.parse);
const f=(x,d=0)=>(x==null||!isFinite(x))?'-':(+x).toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d});
const med=a=>{a=a.filter(x=>x!=null&&isFinite(x)).sort((x,y)=>x-y);return a.length?a[Math.floor((a.length-1)/2)]:NaN;};
const serAt=(v,d)=>{let x=null;for(const r of R.ser[v]){if(r[0]<=d)x=r;else break;}return x;};
const vids=Object.keys(R.ser);
const alive=(v,d)=>{const r=serAt(v,d);return r&&r[0]>=d?r[1]:0;};
const E=vids.filter(v=>alive(v,300)>0&&alive(v,D1)===0), S=vids.filter(v=>alive(v,D1)>0), O=vids.filter(v=>alive(v,300)===0||(!E.includes(v)&&!S.includes(v)));
const sows={};for(const k in R.cells){const v=k.split(':')[0];const o=sows[v]||(sows[v]={spring:0,winter:0});for(const s of R.cells[k].seq)if(s[3]==='s'){if(s[0]<=117)o.spring++;else if(s[0]>=213&&s[0]<=274)o.winter++;}}
const byDay={};for(const o of DAYS){byDay[o.day]={};for(const r of o.v)byDay[o.day][r[0]]=r;}
function flow(vs,d0,d1){const o={};let need=0;for(const d of DAYS){if(d.day<d0||d.day>d1)continue;for(const v of vs){const r=byDay[d.day][v];if(r)need+=r[11];const F=d.f[v];if(!F)continue;for(const k in F){const t=k.split(':')[0],c=k.split(':')[1];const kk=t==='prod'?'prod:'+c:t;const a=o[kk]||(o[kk]=[0,0]);a[0]+=F[k][0];a[1]+=F[k][1];}}}return {o,need};}
const g=(o,k,i)=>(o[k]?o[k][i]:0);
const rows=[];
for(const [nm,vs] of [['비워진(날 301 ~ '+D1+')',E],['남은(날 '+D1+' 에 사람 있음)',S],['세계',vids]]){
  let p300=0,fe300=0,pop120=0;for(const v of vs){const r=serAt(v,300);if(r&&r[0]>=300){p300+=r[1];fe300+=r[3];}const q=byDay[120]&&byDay[120][v];if(q)pop120+=q[11];}
  const sp=vs.reduce((s,v)=>s+((sows[v]||{}).spring||0),0), sw=vs.reduce((s,v)=>s+((sows[v]||{}).winter||0),0);
  const a=flow(vs,1,300), w=flow(vs,D0,D1);
  const per=(k,i=0)=>w.need?g(w.o,k,i)/w.need:NaN;
  const tradeNet=(g(w.o,'trade',0)-g(w.o,'trade',1))/w.need;
  rows.push({nm,n:vs.length,p300,fe300,pop120,sp,sw,harvShare:a.need?g(a.o,'harvB',0)/a.need:NaN,
    wH:per('harvB'),wG:per('prod:g'),wF:per('prod:f'),wO:(['prod:m','prod:w','prod:x'].reduce((s,k)=>s+g(w.o,k,0),0))/w.need,wFo:per('forage'),wHu:per('hunt'),wTi:per('trade'),wTn:tradeNet,wEat:g(w.o,'eat',1)/w.need,wSp:g(w.o,'spoil',1)/w.need,need:w.need});
}
console.log(`비워진 ${E.length}곳: ${E.join(',')} · 남은 ${S.length}곳 · 그 밖(날 300 전에 빔 등) ${O.length}`);
console.log('| 묶음 | 마을 | 날 300 인구 | 날 300 곳간 날치 | 사람당 봄 심은 칸(날 120 사람) | 겨울 곡식 칸(날 213 ~ 274) · 봄 칸 대비 | 밭 거둠 ÷ 먹을 양(날 1 ~ 300) |');
console.log('|---|---:|---:|---:|---:|---:|---:|');
for(const r of rows)console.log(`| ${r.nm} | ${r.n} | ${f(r.p300)} | ${f(r.fe300/r.p300,1)} | ${f(r.sp/r.pop120,1)} | ${f(r.sw)} · ${f(100*r.sw/r.sp,0)} % | ${f(100*r.harvShare,1)} % |`);
console.log('\n날 301 ~ '+D1+' 사람당 하루 들어온 먹을 것(fe · 먹을 양 1 = 사람 하루) — 들어옴만(짐은 들어옴 · 순):');
console.log('| 묶음 | 사람-날 | 밭 거둠(몸) | 덤 곡식(econ 곡물 산출) | 어부 · 고기잡이(econ 생선 산출) | 그 밖 산출 | 채집 | 사냥 | 받은 짐 · 순 | 들어온 합 | 먹음 | 썩음 |');
console.log('|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|');
for(const r of rows){const tot=r.wH+r.wG+r.wF+r.wO+r.wFo+r.wHu+r.wTi;console.log(`| ${r.nm} | ${f(r.need)} | ${f(r.wH,3)} | ${f(r.wG,3)} | ${f(r.wF,3)} | ${f(r.wO,3)} | ${f(r.wFo,3)} | ${f(r.wHu,3)} | ${f(r.wTi,3)} · ${f(r.wTn,3)} | **${f(tot,3)}** | ${f(r.wEat,3)} | ${f(r.wSp,3)} |`);}
// 마을마다(비워진 먼저)
console.log('\n마을마다: 날 300 인구 · 곳간 날치 · 날 301 ~ 360 들어온 합/사람-날 · 첫 굶음 · 빈 날');
console.log('| 마을 | 묶음 | 날 300 인구 | 곳간 날치 | 들어온/사람-날 | 덤 곡식 | 생선 산출 | 밭 거둠 | 굶어 죽음(301~'+D1+') | 빈 날 |');console.log('|---:|---|---:|---:|---:|---:|---:|---:|---:|---:|');
for(const v of [...E,...S]){const r=serAt(v,300);const w=flow([v],D0,D1);const T=['harvB','prod:g','prod:f','prod:m','prod:w','prod:x','forage','hunt','trade'].reduce((s,k)=>s+g(w.o,k,0),0);
  let ed=null;for(const x of R.ser[v])if(x[0]>300&&x[1]===0){ed=x[0];break;}if(ed==null){const a=R.ser[v];if(a[a.length-1][0]<D1&&a[a.length-1][0]>300)ed=a[a.length-1][0]+1;}
  const st=(serAt(v,D1)||[0,0,0,0,0,0])[5]-(r?r[5]:0);
  console.log(`| ${v} | ${E.includes(v)?'빈':'남'} | ${r?r[1]:0} | ${r&&r[1]?f(r[3]/r[1],1):'-'} | ${w.need?f(T/w.need,3):'-'} | ${w.need?f(g(w.o,'prod:g',0)/w.need,3):'-'} | ${w.need?f(g(w.o,'prod:f',0)/w.need,3):'-'} | ${w.need?f(g(w.o,'harvB',0)/w.need,3):'-'} | ${st} | ${ed==null?'-':ed} |`);}

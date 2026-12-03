// T1580 표 만들기 — raw(/tmp/t1580.json 사본 raw.json) + t17 JSON 들 → 표.md 의 숫자 부분(stdout)
const fs=require('fs');const D=__dirname;const rd=(f)=>JSON.parse(fs.readFileSync(f,'utf8'));
const raw=rd(D+'/raw.json'), after=rd(D+'/after_400_t17.json'), before=rd(D+'/before_T1569_t17.json');
const V='농촌10';const by=(a,f)=>{const m={};for(const x of a){const k=f(x);m[k]=(m[k]||0)+1;}return m;};
const rows=raw.days.filter(x=>x.v===V);const at=(d)=>rows.find(r=>r.day===d);
const fm=(d)=>{const r=at(d);return r?(r.jobs.farmer||0):'-'};
const w=rows.filter(r=>r.day>=150&&r.day<=200);const mn=w.reduce((a,r)=>(r.jobs.farmer||0)<a.v?{v:r.jobs.farmer||0,d:r.day}:a,{v:1e9,d:0});
const sw=raw.sw.filter(e=>e.v===V&&e.day>=140&&e.day<=200&&e.from==='farmer');
console.log('농촌10 농부: 162='+fm(162)+' 165='+fm(165)+' 최소(150~200)='+mn.v+'@'+mn.d+' 400='+fm(399)+'(마지막 기록날 '+rows[rows.length-1].day+') N@162='+(at(162)||{}).N);
console.log('농촌10 농부 전직(140~200): '+sw.length+' ('+JSON.stringify(by(sw,e=>'→'+e.to))+') 농부→채집꾼 '+sw.filter(e=>e.to==='forager').length);
const cmp=(k,f)=>console.log(k+' | before '+f(before)+' | after '+f(after));
cmp('인구',j=>j.base.pop);cmp('소멸(dead/ever)',j=>j.base.dead+'/'+j.base.ever);cmp('빈 마을(vpop 0)',j=>j.vpop.filter(x=>!x.pop).length+' ['+j.vpop.filter(x=>!x.pop).map(x=>x.name)+']');
cmp('굶어 죽음 fdDeadTot',j=>j.fdDeadTot);cmp('도구 재고/Q/부족',j=>JSON.stringify(j.tool));
console.log('stat',JSON.stringify(raw.stat));
const shortL=raw.last.filter(x=>x.N>0&&x.stock<x.td*0.7&&x.stone<x.work);
console.log('끝 마을 수',raw.last.length,'도구커버리지<0.7:',raw.last.filter(x=>x.N>0&&x.stock<x.td*0.7).length,' ∧ 돌 모자람(곳간 돌<하루재료):',shortL.length);
console.log('| 마을 | 마지막 날 | N | 도구 | 필요(td) | 커버리지 | 곳간 돌 | 하루 재료 | 땅 돌 |\n|---|---|---|---|---|---|---|---|---|');
for(const x of shortL)console.log(`| ${x.v} | ${x.day} | ${x.N} | ${x.stock.toFixed(1)} | ${x.td} | ${(x.stock/Math.max(x.td,1e-9)).toFixed(2)} | ${x.stone.toFixed(1)} | ${x.work.toFixed(1)} | ${x.land.toFixed(2)} |`);
const emptyOrDying=raw.last.filter(x=>x.day<399||x.N===0);console.log('마지막 기록이 399 전(소멸) 마을:',emptyOrDying.map(x=>x.v+'@'+x.day).join(','));

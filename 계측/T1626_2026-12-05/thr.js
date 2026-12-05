const {run,N}=require('./chain.js');
const out=[];let first=null,half=null,full=null;
for(let r=50;r<=600;r+=0.5){const o=run('',Array(N).fill(r));
  if(first==null&&o.links>0)first={r,o};
  if(half==null&&o.none<=o.pairs/2)half={r,o};
  if(full==null&&o.none===0){full={r,o};break;}}
for(const [k,x] of [['첫 고리',first],['사슬 없는 쌍 ≤ 절반',half],['모두 이어짐',full]]) console.log(k, 'r=',x.r,'m · 고리',x.o.links,'· 없는 쌍',x.o.none,'· 가운데',x.o.median,'· 가장 긴',x.o.max,'· 고리0 마을',x.o.isolated);
require('fs').writeFileSync(require('path').join(__dirname,'thr.json'),JSON.stringify({first:{r:first.r,links:first.o.links,none:first.o.none,median:first.o.median,max:first.o.max},half:{r:half.r,links:half.o.links,none:half.o.none,median:half.o.median,max:half.o.max,isolated:half.o.isolated},full:{r:full.r,links:full.o.links,none:0,median:full.o.median,max:full.o.max}}));

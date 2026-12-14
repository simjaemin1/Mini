// s85.js <tag...> — 여섯 합: 돌 연장 쥔 몫(농부-날 무게 아님 · 도구 쓰는 이 무게) · 실려 온 먹을 것 · 실려 온 돌 · 곳간 돌 평균 · 석공 평균 · 곳간 연장 평균
const fs=require('fs');const SIX=['농촌9','농촌10','농촌14','농촌15','농촌18','농촌20'];
const pick=(p)=>fs.readdirSync('.').find(x=>x.startsWith(p)&&!x.endsWith('err')&&!x.endsWith('.gz'));
const out=[];for(const t of process.argv.slice(2)){const S=JSON.parse(fs.readFileSync(pick(t+'.srv.'))),E=JSON.parse(fs.readFileSync(pick(t+'.e.')));
let a=0,n=0,st=0,ma=0,tl=0,dd=0;for(const [d,R] of S.D){for(const v of SIX){const x=R[S.names.indexOf(v)];if(!x[0])continue;if(x[2]){a+=x[3]*x[2];n+=x[2];}st+=x[5];ma+=x[6];tl+=x[4];}dd++;}
const fin=E.ARR.filter(x=>SIX.includes(x[3])).reduce((q,x)=>q+x[4],0),sin=E.ARR.filter(x=>SIX.includes(x[3])).reduce((q,x)=>q+x[5],0);
out.push({t,share:+(100*a/n).toFixed(0),foodIn:Math.round(fin),stoneIn:Math.round(sin),stone:+(st/dd).toFixed(0),mason:+(ma/dd).toFixed(1),tool:+(tl/dd).toFixed(0)});}
console.log(JSON.stringify(out));

// tl.js <dir> <tag...> — 연장 흐름: EV 연장 사고팔기(살 마을이 여섯 · 밖) · 여섯이 판 연장 · 세계 연장 거래 합
const fs=require('fs');const dir=process.argv[2];const SIX=['농촌9','농촌10','농촌14','농촌15','농촌18','농촌20'];const TL={tool:1,bronze_tool:1,iron_tool:1};
for(const t of process.argv.slice(3)){const f=fs.readdirSync(dir).find(x=>x.startsWith(t+'.e.'));const E=JSON.parse(fs.readFileSync(dir+'/'+f));
const ev=E.EV.filter(e=>TL[e[4]]);const sum=a=>+a.reduce((s,e)=>s+e[5],0).toFixed(0);const cost=a=>a.reduce((s,e)=>s+e[6],0);
const toSix=ev.filter(e=>SIX.includes(e[2])),fromSix=ev.filter(e=>SIX.includes(e[3]));
console.log(t,'연장 거래',ev.length,'번',sum(ev),'자루 · 평균값',(cost(ev)/sum(ev)).toFixed(2),'| 여섯이 산',toSix.length,'번',sum(toSix),'| 여섯이 판',fromSix.length,'번',sum(fromSix));}

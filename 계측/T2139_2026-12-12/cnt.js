const fs=require('fs');const D=process.argv[2];const bot=JSON.parse(fs.readFileSync(D+'/bot.json'));const stop=bot.stopAbs||Infinity;
const B=fs.readFileSync(D+'/blocks.jsonl','utf8').trim().split('\n').map(JSON.parse);const inn=B.filter(b=>b.abs<stop),out=B.filter(b=>b.abs>=stop);
const c=(L,x)=>L.filter(b=>b.ms>x).length;const mx=(L)=>L.reduce((m,b)=>Math.max(m,b.ms),0);
console.log(D,'stop',stop===Infinity?'-':new Date(stop).toISOString().slice(11,19),'in: >100',c(inn,100),'>500',c(inn,500),'>1000',c(inn,1000),'max',mx(inn),'| after stop:',out.map(b=>b.ms).join(','));

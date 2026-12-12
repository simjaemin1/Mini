const fs=require('fs');const dir=process.argv[2],name=process.argv[3];
const j=JSON.parse(fs.readFileSync(dir+'/night.json'));
const H=fs.existsSync(dir+'/harm.jsonl')?fs.readFileSync(dir+'/harm.jsonl','utf8').trim().split('\n').filter(Boolean).map(JSON.parse):[];
const nun=j.screen.find(s=>/미워합니다|눈총/.test(s.text)&&s.src==='알림');
console.log(name,'fire',j.fireSec,'눈총',nun?nun.sec+'s '+nun.text.slice(0,80):'없음','harm',H.length,'landLines',j.landLines.length);
for(const l of j.landLines)console.log('  line',l.sec,l.text);
for(const h of H)console.log('  harm',h.vil,h.why,JSON.stringify(h.raw),'d',h.d,'tot',h.tot);
console.log('  steps',j.steps.map(s=>s.sec+':'+s.item).join(' | '));

const fs=require('fs');
for(const t of process.argv.slice(2)){const L=fs.readFileSync(`/root/t2176/${t}/t2213.jsonl`,'utf8').trim().split('\n').map(JSON.parse).filter(o=>o.s);
 const a=L[0],z=L.find(o=>o.at-a.at>=1200000)||L[L.length-1];let bs=0;for(let i=1;i<L.length&&L[i].at<=z.at;i++)bs+=L[i-1].npc*(L[i].at-L[i-1].at)/1000;
 const d=(k,o)=>z[o][k]-a[o][k];
 console.log(t,JSON.stringify({span:Math.round((z.at-a.at)/1000),bodySec:Math.round(bs),calls:d('calls','s'),perBodySec:+(d('calls','s')/bs).toFixed(4),outdoor:d('outdoor','s'),indoorSteps:d('n','s'),hpIn:d('hpLost','s'),hpOut:d('hpLost','o'),hp:d('hpLost','s')+d('hpLost','o'),froze:d('froze','s')+d('froze','o'),npc:[a.npc,z.npc]}));}

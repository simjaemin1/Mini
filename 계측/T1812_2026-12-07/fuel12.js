// T1812 덧붙임 — 붓는 마을 넷의 날 151 ~ 200 합(하루 줄은 훅에 없음): 대장장이 사람날 × 0.5 = 연료 단계 야금공 몫 상한 ↔ 제련이 뺀 숯 · 통나무
const fs=require('fs');const [,,dir,wf]=process.argv;
const L=JSON.parse(fs.readFileSync(dir+'/seg-100.t1696obs')).ledger;const W=JSON.parse(fs.readFileSync(wf));
const r150=Object.fromEntries(W['150'].rows.map(r=>[r.name,r])),r200=Object.fromEntries(W['200'].rows.map(r=>[r.name,r]));
console.log('| 마을 | 부은 청동 151~200 | 대장장이 사람날 | 연료 단계 야금공 몫(× 0.5 · 나무) | 제련이 뺀 숯 | 제련이 뺀 통나무 | 숯가마 통나무 |');console.log('|---|---|---|---|---|---|---|');
for(const n of Object.keys(r200).filter(n=>r200[n].bzMade>0)){const a=r150[n],b=r200[n],j=L[n].blk[3].jobs;const sm=(j.smith||0)+(j.weaponsmith||0)+(j.armorsmith||0);
 console.log(`| ${n} | ${(b.bzMade-a.bzMade).toFixed(1)} | ${sm} | ${(sm*0.5).toFixed(1)} | ${(b.smCh-a.smCh).toFixed(1)} | ${(b.smWood-a.smWood).toFixed(1)} | ${(b.kilnWood-a.kilnWood).toFixed(1)} |`);}

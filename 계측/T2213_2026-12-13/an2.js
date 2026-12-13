const fs=require('fs');const R={};
for(const t of process.argv.slice(2)){const A=JSON.parse(fs.readFileSync(`/root/t2103/${t}/blocks-attr.json`));const t0=A.profSpan[0];
 for(const b of A.blocks){if(b.ms<=50)continue;const p=(b.path||b.stack||'');const key=JSON.stringify(b).match(/(_t427[A-Za-z]*|_t719[A-Za-z]*|npcReach[A-Za-z]*|_oreScanRow|_dayEdge|tickCaravanBodies|_t1861Sweep|_t1861Cold|deferLate|_warSnapAtomicSave|_drainTickJobs|_t2200Rebuild)/);const k=key?key[1]:'other';R[k]=R[k]||{};R[k][t]=(R[k][t]||[0,0]);R[k][t][0]++;R[k][t][1]+=b.ms;}}
for(const k in R)console.log(k.padEnd(20),JSON.stringify(R[k]));

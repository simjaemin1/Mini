'use strict';
// Include actual site/bo/id/dbId values; no ART omission or normalization.
const fs=require('fs'),path=require('path');const R=process.argv[2],a=process.argv[3],b=process.argv[4];
let differences=0;
for(const d of [46,60,66]){
 const af=path.join(R,a,'obs',`dump-1020-d${d}-${a}.json`),bf=path.join(R,b,'obs',`dump-1020-d${d}-${b}.json`);
 if(!fs.existsSync(af)||!fs.existsSync(bf)){console.log(JSON.stringify({d,missing:true}));continue;}
 const A=JSON.parse(fs.readFileSync(af)),B=JSON.parse(fs.readFileSync(bf));
 const ks=[...new Set([...Object.keys(A),...Object.keys(B)])].filter(k=>/^V\[\d+\]\._site(?:\.|$)/.test(k));
 const diff=ks.filter(k=>A[k]!==B[k]).map(k=>({key:k,a:A[k],b:B[k]}));differences+=diff.length;console.log(JSON.stringify({d,fields:ks.length,differences:diff}));
}
process.exitCode=differences?1:0;

'use strict';
// S6's unchanged raw daily hashes include the entire site/bo subtree. Inspect
// those hashes without its ART filter; never remove or normalize any field.
const fs=require('fs'),path=require('path');const [root,a,b,cut='45']=process.argv.slice(2);
const load=id=>new Map(fs.readFileSync(path.join(root,id,'obs/day-1020.jsonl'),'utf8').trim().split('\n').map(l=>{const r=JSON.parse(l);return[r.day,r];}));
const A=load(a),B=load(b);let bad=0,days=0,fields=0,details=[];
for(const[d,x]of A)if(d>+cut&&B.has(d)){days++;const y=B.get(d),ks=[...new Set([...Object.keys(x.h||{}),...Object.keys(y.h||{})])].filter(k=>/^V\[\*\]\._site(?:\.|$)/.test(k));fields+=ks.length;const diff=ks.filter(k=>x.h[k]!==y.h[k]);if(diff.length){bad++;details.push({day:d,fields:diff});}}
console.log(JSON.stringify({a,b,days,fields,differentDays:bad,details}));process.exitCode=bad?1:0;

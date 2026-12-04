'use strict';
const fs=require('fs'),path=require('path'),vm=require('vm');
const [a,b,end='66']=process.argv.slice(2);
// Evaluate the four original S6 predicates verbatim; no new field exclusions.
const source=fs.readFileSync(path.join(__dirname,'../T1572_2026-12-03/war/cmp.js'),'utf8');
const declarations=['NOISE','ART','SCOPE','EXCL'].map(n=>source.split('\n').find(l=>l.startsWith('const '+n+' = '))).join('\n');
const P=vm.runInNewContext(declarations+'\n;({NOISE,ART,SCOPE,EXCL})');
const load=d=>new Map(fs.readFileSync(path.join(d,'obs/day-1020.jsonl'),'utf8').trim().split('\n').map(l=>{const r=JSON.parse(l);return[r.day,r];}));
const A=load(a),B=load(b),details=[];let days=0,siteBad=0;
for(const [day,x]of A)if(day>=1&&day<=+end&&B.has(day)){
 const y=B.get(day);days++;
 const keys=[...new Set([...Object.keys(x.h),...Object.keys(y.h)])];
 const different=keys.filter(k=>x.h[k]!==y.h[k]&&P.SCOPE.test(k)&&!P.NOISE.test(k)&&!P.ART.test(k)&&!P.EXCL.test(k));
 const sites=keys.filter(k=>/^V\[\*\]\._site(?:\.|$)/.test(k)&&x.h[k]!==y.h[k]);if(sites.length)siteBad++;
 if(different.length||x.pop!==y.pop||x.fp!==y.fp)details.push({day,fields:different,pop:[x.pop,y.pop],fp:[x.fp,y.fp]});
}
console.log(JSON.stringify({a,b,end:+end,days,differentDays:details.length,siteDifferentDays:siteBad,details}));process.exitCode=details.length||siteBad?1:0;

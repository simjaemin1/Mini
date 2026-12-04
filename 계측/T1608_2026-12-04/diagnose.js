'use strict';
// Read-only S6 dump/skip evidence. No product/hashing changes.
const fs=require('fs'),path=require('path'),crypto=require('crypto');
const root=process.argv[2];
const read=f=>JSON.parse(fs.readFileSync(f,'utf8'));
const hash=s=>crypto.createHash('sha1').update(s).digest('hex').slice(0,12);
const nums=new Map(Array.from({length:10000},(_,n)=>[hash('d'+n),n]));
const A=read(path.join(root,'u/obs/dump-1020-d45-u.json'));
const B=read(path.join(root,'d45/obs/dump-1020-d45-d45-first.json'));
const rows=[];
for(const k of new Set([...Object.keys(A),...Object.keys(B)])) if(A[k]!==B[k] && /^V\[\d+\]\.(npcPids|pop|_dryN|_site)/.test(k)) rows.push({key:k,before:nums.get(A[k])??A[k],boot:nums.get(B[k])??B[k]});
console.log(JSON.stringify({diffs:rows,skips:fs.readFileSync(path.join(root,'d45/skip.jsonl'),'utf8')},null,2));

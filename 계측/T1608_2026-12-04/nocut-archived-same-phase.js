'use strict';
// Compare a live first-after-boot S6 full dump with the uninterrupted S6 daily
// hash of the same boundary. Keep raw exit/day records unchanged.
const fs=require('fs'),crypto=require('crypto'),path=require('path');
const [root,tag,dayS]=process.argv.slice(2),day=+dayS;
const U=new Map(fs.readFileSync(path.join(root,'u/obs/day-1020.jsonl'),'utf8').trim().split('\n').map(l=>{const r=JSON.parse(l);return[r.day,r];})).get(day);
const fileTag=JSON.parse(fs.readFileSync(path.join(root,tag,'progress.json'))).tag;
const D=JSON.parse(require('child_process').execFileSync('tar',['-I','zstd --long=29 -d','-xOf','/workspace/scratch/t1608-corpse-lastframe.long.tar.zst','t1608-corpse-corners/runs/lastframe/obs/dump-1020-d60-lastframe-first.json'],{maxBuffer:256*1024*1024})),groups={},H={};
for(const[p,h]of Object.entries(D)){const q=p.replace(/\[[^\]]*\]/g,'[*]');if((q.match(/[.\[]/g)||[]).length>3)continue;(groups[q]||=[]).push(p+':'+h);}
for(const[q,a]of Object.entries(groups)){a.sort();H[q]=crypto.createHash('sha1').update(a.join(',')).digest('hex').slice(0,12);}
const NOISE=/^(P|P\[\*\]|CM|CM\.chunks|CM\.chunks\[\*\]|CM\.chunks\[\*\]\.mobs|CM\.chunks\[\*\]\.mobs\[\*\]|S|Z)$|\.(playerId|packId)$/;
const ART=/^(V|W|B|B\[\*\](\..*)?|V\[\*\]|V\[\*\]\.econ|V\[\*\]\.econ\._near20|V\[\*\]\.econ\._weather|V\[\*\]\._bxQ|V\[\*\]\._site(\..*)?)$/;
const EXCL=/^V\[\*\]\._t719N(\[\*\])?$/;
const diff=[...new Set([...Object.keys(U.h),...Object.keys(H)])].filter(k=>U.h[k]!==H[k]&&/^(V|W|econG)/.test(k)&&!NOISE.test(k)&&!ART.test(k)&&!EXCL.test(k));
console.log(JSON.stringify({tag,day,comparison:'live after boot versus uninterrupted same boundary',differences:diff,values:diff.map(k=>[k,U.h[k],H[k]])}));process.exitCode=diff.length?1:0;

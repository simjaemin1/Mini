// 쓰기: node war.js <sbc 폴더> <시드> — 교전 줄(⚔️ D### 전투 … → 승패 사상 공N·방M) · 판 JSON 여덟 수 · 전쟁 죽음 몸
const fs=require('fs'),path=require('path');const [dir,seed]=process.argv.slice(2);
const L=fs.readFileSync(path.join(dir,`sbc-${seed}.log`),'utf8').split('\n').filter(l=>/⚔️ D\d+ 전투 /.test(l));
let a=0,b=0,wA=0,wB=0;const rows=[];
for(const l of L){const m=l.match(/D(\d+) 전투 (\S+) vs (\S+?)\[.*?→ (\S+) 사상 공(\d+)·방(\d+)/);if(!m)continue;rows.push(`D${m[1]} ${m[2]}→${m[3]} ${m[4]} 공${m[5]}·방${m[6]}`);a+=+m[5];b+=+m[6];if(/공격승|함락/.test(m[4]))wA++;else wB++;}
let J={};try{J=JSON.parse(fs.readFileSync(path.join(dir,`sbc-${seed}.json`)));}catch(e){}
const e=J.eight||{};console.log(JSON.stringify({seed,pop:e.pop,starve:e.dead,empty:J.empty,eight:e,warBody:J.bodyExit&&J.bodyExit.died.war,battles:rows.length,atk:a,def:b,atkWin:wA,defWin:wB,rows}));

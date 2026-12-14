// node sum.js <arm 폴더(sbc-* 안)> <시드> — 여덟 수 · 굶어 죽음 · 빈 · 전쟁 하루 요약 끝 줄(전투 · 공승/방승 · 사상) · 관찰기 교전별 공 · 방 몸 죽음 · 궤주 뒤 죽음
const fs=require('fs'),path=require('path');const [dir,seed,obsDir]=process.argv.slice(2);
const log=fs.readFileSync(path.join(dir,`sbc-${seed}.log`),'utf8').split('\n');
const last=log.filter(l=>/전쟁 day \d+:/.test(l)).pop()||'';const m=last.match(/전투 (\d+)\(공승(\d+)\/방승(\d+)\) 사상 (\d+)/)||[];
let J={};try{J=JSON.parse(fs.readFileSync(path.join(dir,`sbc-${seed}.json`)));}catch(e){}
const o={seed,pop:J.eight&&J.eight.pop,starve:J.eight&&J.eight.dead,empty:J.empty,warBody:J.bodyExit&&J.bodyExit.died.war,battles:+m[1],atkWin:+m[2],defWin:+m[3],cas:+m[4],eight:J.eight};
if(obsDir){let F=[],B=[];const pid=String(process.argv[5]||'');for(const x of fs.readdirSync(obsDir).filter(x=>x.startsWith('obs')&&(!pid||x.includes(pid)))){const j=JSON.parse(fs.readFileSync(path.join(obsDir,x)));F=F.concat(j.fights);B=B.concat(j.battles||[]);}
 let dA=0,dB=0,rA=0,rD=0;for(const f of F)for(const u of Object.values(f.U)){if(u.deadT!=null){if(u.side==='A')dA++;else dB++;} if(u.routT!=null){rA++; if(u.deadT!=null)rD++;}}
 Object.assign(o,{fights:F.length,bodyDeadA:dA,bodyDeadB:dB,routers:rA,routDead:rD,battleLines:B.length});}
console.log(JSON.stringify(o));

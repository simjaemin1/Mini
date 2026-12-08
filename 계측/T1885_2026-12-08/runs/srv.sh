#!/bin/bash
# srv.sh <arm a|c> — FR-d1130 체크포인트를 이 가지 코드로 60날 잇기(t1870 꼴)
set -eu
ARM=$1; D=/tmp/t1885/srv-$ARM; rm -rf $D; mkdir -p $D; tar -C $D -xzf /mnt/project-files/worlds/T1787/FR-d1130-ck.tgz
ls $D >&2
ARM=$ARM D=$D node -e '
const fs=require("fs"),path=require("path");let f=process.env.D+"/progress.json";if(!fs.existsSync(f)){const s=fs.readdirSync(process.env.D);for(const x of s){const g=path.join(process.env.D,x,"progress.json");if(fs.existsSync(g)){f=g;break;}}}
const p=JSON.parse(fs.readFileSync(f));p.dir=path.dirname(f);p.tag="t1885"+process.env.ARM;p.days=1191;p.cuts=(p.cuts||[]).filter(x=>x<=1130).concat([1190]);p.ck=1130;p.tries=0;p.done=false;p.segs=p.segs.filter(s=>s.to<=1130);
const e=p.env;e.NODE_OPTIONS="--require /home/user/Mini/scripts/server-baseline-check.js --require /home/user/Mini/계측/T1885_2026-12-08/t1885-srv.cjs";e.T1885_SRV="/tmp/t1885/srv-"+process.env.ARM+".jsonl";delete e.T1518_FUEL_COLD;
if(process.env.ARM==="c"){e.T1457_NO_K_DEATH="1";e.T1838_HEALTH_NO_DEL="1";}
fs.writeFileSync(f,JSON.stringify(p,null,1));console.log(f,JSON.stringify(p.cuts),JSON.stringify(e));'

#!/bin/bash
# srv.sh <arm a|c> — FR-d1130 체크포인트를 이 가지 코드로 60날 잇기(t1870 꼴)
set -eu
ARM=$1; D=/tmp/t1918/srv-$ARM; rm -rf $D; mkdir -p $D; tar -C $D -xzf /mnt/project-files/worlds/T1787/FR-d1130-ck.tgz
ls $D >&2
ARM=$ARM D=$D node -e '
const fs=require("fs"),path=require("path");let f=process.env.D+"/progress.json";if(!fs.existsSync(f)){const s=fs.readdirSync(process.env.D);for(const x of s){const g=path.join(process.env.D,x,"progress.json");if(fs.existsSync(g)){f=g;break;}}}
const p=JSON.parse(fs.readFileSync(f));p.dir=path.dirname(f);p.tag="t1918"+process.env.ARM;p.days=1251;p.cuts=(p.cuts||[]).filter(x=>x<=1130).concat([1160,1190,1220,1250]);p.ck=1130;p.tries=0;p.done=false;p.segs=p.segs.filter(s=>s.to<=1130);
const e=p.env;e.NODE_OPTIONS="--require /home/user/Mini/계측/T1894_2026-12-08/t1894-srv.cjs --require /home/user/Mini/scripts/server-baseline-check.js";e.T1894_SRV="/tmp/t1918/srv-"+process.env.ARM+".jsonl";delete e.T1518_FUEL_COLD;
if(process.env.ARM==="d"){e.T1457_NO_K_DEATH="1";e.T1838_HEALTH_NO_DEL="1";}if(process.env.ARM==="d")e.T1769_BIRTH_IN_K="1";
fs.writeFileSync(f,JSON.stringify(p,null,1));console.log(f,JSON.stringify(p.cuts),JSON.stringify(e));'

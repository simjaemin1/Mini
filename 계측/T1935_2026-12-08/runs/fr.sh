#!/bin/bash
# fr.sh <arm on|off> — FR-d1130 체크포인트 120날(마디 1160 · 1190 · 1220 · 1250) · T1918 srv18 꼴
set -eu
ARM=$1; D=/tmp/t1935/fr-$ARM; rm -rf $D; mkdir -p $D; tar -C $D -xzf /mnt/project-files/worlds/T1787/FR-d1130-ck.tgz
ARM=$ARM D=$D node -e '
const fs=require("fs"),path=require("path");let f=process.env.D+"/progress.json";if(!fs.existsSync(f)){const s=fs.readdirSync(process.env.D);for(const x of s){const g=path.join(process.env.D,x,"progress.json");if(fs.existsSync(g)){f=g;break;}}}
const p=JSON.parse(fs.readFileSync(f));p.dir=path.dirname(f);p.tag="t1935"+process.env.ARM;p.days=1251;p.cuts=(p.cuts||[]).filter(x=>x<=1130).concat([1160,1190,1220,1250]);p.ck=1130;p.tries=0;p.done=false;p.segs=p.segs.filter(s=>s.to<=1130);
const e=p.env;e.NODE_OPTIONS="--require /home/user/Mini/계측/T1894_2026-12-08/t1894-srv.cjs --require /home/user/Mini/scripts/server-baseline-check.js";e.T1894_SRV="/tmp/t1935/fr-"+process.env.ARM+".jsonl";delete e.T1518_FUEL_COLD;delete e.T1929_FAMINE_MF;
if(process.env.ARM==="on")e.T1929_FAMINE_MF="1";
fs.writeFileSync(f,JSON.stringify(p,null,1));console.log(f,JSON.stringify(e));'
cd /home/user/Mini; s=$(date +%s); env -u T1929_FAMINE_MF SBC_HOOK=1 node scripts/t1308-long-run.js --resume $D > /tmp/t1935/fr-$ARM.out 2>&1 || true
echo "EXIT $(( $(date +%s)-s ))s" >> /tmp/t1935/fr-$ARM.out

#!/bin/bash
# run30.sh <이름> [K=V …] — live-d100b 사본 · 가상 시계(T577_BODY) · 날 130 까지 · 상한 90분
n=$1; shift; D=${RUNROOT:-/home/user/t2119}/$n; rm -rf $D; mkdir -p $D
tar -C $D -xzf /mnt/project-files/worlds/T1879/live-d100b.tgz
node -e '
const fs=require("fs"),D=process.argv[1],p=D+"/progress.json",o=JSON.parse(fs.readFileSync(p));
o.dir=D;o.done=false;o.days=130;o.cuts=[130];o.tries=0;
const env={T577_BODY:"1",LIVE_OUT:D+"/live.jsonl",NODE_OPTIONS:"--require /tmp/t2119/obs30.cjs"};
for(const kv of process.argv.slice(2)){const i=kv.indexOf("=");env[kv.slice(0,i)]=kv.slice(i+1);}
o.env=env;fs.writeFileSync(p,JSON.stringify(o,null,1));console.log(JSON.stringify(o.env));' $D "$@"
cd /tmp/t1974/flip
setsid node scripts/t1308-long-run.js --resume $D > $D/run.out 2>&1 &
RP=$!; t0=$(date +%s)
while kill -0 $RP 2>/dev/null; do sleep 30; [ $(( $(date +%s)-t0 )) -ge 5400 ] && { echo "상한 90분" >> $D/run.out; break; }; done
kill -9 -- -$RP 2>/dev/null; sleep 2
echo "끝 $(( $(date +%s)-t0 ))초" >> $D/run.out

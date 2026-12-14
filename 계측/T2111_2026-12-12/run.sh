#!/bin/bash
# run.sh <이름> [env K=V …] — live-d100b 사본 · 실제 시계 · 날 마감 하나 지나 2분 뒤 끊음(상한 35분)
n=$1; shift; D=/home/user/t2111/$n; rm -rf $D; mkdir -p $D
tar -C $D -xzf /mnt/project-files/worlds/T1879/live-d100b.tgz
node -e '
const fs=require("fs"),D=process.argv[1],p=D+"/progress.json",o=JSON.parse(fs.readFileSync(p));
o.dir=D;o.done=false;o.days=1000;if(o.cuts)o.cuts=[1000];o.tries=0;
const env={T577_BODY:"1",T745_VCLOCK:"0",LIVE_OUT:D+"/live.jsonl",NODE_OPTIONS:"--require /tmp/t2111/obs.cjs"};
for(const kv of process.argv.slice(2)){const i=kv.indexOf("=");env[kv.slice(0,i)]=kv.slice(i+1);}
o.env=env;fs.writeFileSync(p,JSON.stringify(o,null,1));console.log(JSON.stringify(o.env));' $D "$@"
cd /tmp/t1974/flip
node scripts/t1308-long-run.js --resume $D > $D/run.out 2>&1 &
RP=$!
t0=$(date +%s); close=0
while true; do
  sleep 20
  now=$(date +%s); el=$((now-t0))
  if [ -f $D/live.jsonl ]; then d=$(tail -1 $D/live.jsonl | node -e 'let s="";process.stdin.on("data",c=>s+=c).on("end",()=>{try{console.log(JSON.parse(s).d)}catch(e){console.log(0)}})'); else d=0; fi
  if [ "$d" -ge 101 ] && [ $close -eq 0 ]; then close=$now; fi
  if [ $close -gt 0 ] && [ $((now-close)) -ge 150 ]; then break; fi
  if [ $el -ge 2100 ]; then echo "상한" >> $D/run.out; break; fi
done
pkill -P $RP; kill $RP 2>/dev/null; sleep 2; pkill -9 -f "zone.js" ; sleep 2
echo "끝 $(( $(date +%s)-t0 ))초 close=$close" >> $D/run.out

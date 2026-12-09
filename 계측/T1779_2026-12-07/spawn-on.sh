#!/usr/bin/env bash
# T1779 — 바탕의 날 400 체크포인트가 서면 켬 팔 폴더로 복사해 T1708_ORE_DEMAND=1 로 --resume
set -u
B=/home/user/t1779/base/run; O=/home/user/t1779/on/run
while true; do
  if [ -f "$B/ck/day" ] && [ "$(cat $B/ck/day)" = "400" ]; then break; fi
  sleep 20
done
sleep 5
mkdir -p "$O" /home/user/t1779/on/tmp; cp -a "$B/ck" "$O/"; cp "$B/progress.json" "$O/progress.json"
node -e '
const fs=require("fs"),f="/home/user/t1779/on/run/progress.json",p=JSON.parse(fs.readFileSync(f));
p.dir="/home/user/t1779/on/run"; p.tag="on"; p.ck=400; p.done=false; p.tries=0; p.segs=p.segs.filter(s=>s.to<=400);
p.env.T1708_ORE_DEMAND="1"; p.env.T1331_PROBE_OUT="/home/user/t1779/on/probe.jsonl";
fs.writeFileSync(f,JSON.stringify(p,null,1)); console.log("on progress", p.ck, p.segs.length);'
cd /home/user/wt-farm && TMPDIR=/home/user/t1779/on/tmp exec node scripts/t1308-long-run.js --resume "$O"

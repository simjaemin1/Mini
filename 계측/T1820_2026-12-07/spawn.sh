#!/usr/bin/env bash
# T1820 — 판 셋: nocap-on = T1804 ㉠ 날 100 체크포인트 → 200 + T1820 켬 · off-on = T1779 base 날 400 → 450 + T1820 켬 · off-off = 같은 판 끔(값 칸 훅 · 지문 = T1815)
ARM=$1
case $ARM in nocap-on) B=/home/user/t1804/nocap/run; DAYS=200; CK=100; ON=1;; off-on) B=/home/user/t1779/base/run; DAYS=450; CK=400; ON=1;; off-off) B=/home/user/t1779/base/run; DAYS=450; CK=400; ON=0;; esac
O=/home/user/t1820/$ARM/run; mkdir -p "$O" /home/user/t1820/$ARM/tmp; cp -a "$B/ck" "$O/"; cp "$B/progress.json" "$O/progress.json"
ARM=$ARM O=$O DAYS=$DAYS CK=$CK ON=$ON node -e '
const fs=require("fs"),f=process.env.O+"/progress.json",p=JSON.parse(fs.readFileSync(f)),A=process.env.ARM,R="/home/user/t1820/"+A;
p.dir=process.env.O; p.tag=A; p.ck=+process.env.CK; p.done=false; p.tries=0; p.days=+process.env.DAYS; p.segs=p.segs.filter(s=>s.to<=p.ck); delete p.ended;
let no=p.env.NODE_OPTIONS.replace(/ --require \S*war-hook2?\.cjs/g,"").replace("--max-old-space-size=6144","--max-old-space-size=6144 --require /home/user/t1815/pick-hook2.cjs");
p.env.T1815_OUT=R+"/pick.json";
if(process.env.ON==="1") p.env.T1820_WARRIOR_MIN="1"; else delete p.env.T1820_WARRIOR_MIN;
if(A.startsWith("nocap")){ no+=" --require /home/user/t1804/war-hook2.cjs"; p.env.T1804_OUT=R+"/war.json"; p.env.T1804_AT="150,200"; }
else { delete p.env.T1708_ORE_DEMAND; no+=" --require /home/user/t1799/war-hook.cjs"; p.env.T1799_OUT=R+"/war.json"; p.env.T1799_AT="450"; p.env.T1331_PROBE_OUT=R+"/probe.jsonl"; }
p.env.NODE_OPTIONS=no; fs.writeFileSync(f,JSON.stringify(p,null,1)); console.log(A,p.ck,p.days,p.env.T1820_WARRIOR_MIN,no);'
cd /home/user/wt-farm && TMPDIR=/home/user/t1820/$ARM/tmp exec node scripts/t1308-long-run.js --resume "$O"

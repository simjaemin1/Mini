#!/usr/bin/env bash
# T1824 — ㉠ 날 100 체크포인트 → 250 · 팔 a(끔) · b(T1820 켬) · c(T1820 + T1815 켬) · 훅 pick-hook3 + war-hook2(날 200 · 250)
ARM=$1; B=/home/user/t1804/nocap/run; R=/home/user/t1824/$ARM; O=$R/run
mkdir -p "$O" $R/tmp; cp -a "$B/ck" "$O/"; cp "$B/progress.json" "$O/progress.json"
ARM=$ARM O=$O R=$R node -e '
const fs=require("fs"),f=process.env.O+"/progress.json",p=JSON.parse(fs.readFileSync(f)),A=process.env.ARM,R=process.env.R;
p.dir=process.env.O; p.tag=A; p.ck=100; p.done=false; p.tries=0; p.days=250; p.segs=p.segs.filter(s=>s.to<=100); delete p.ended;
let no=p.env.NODE_OPTIONS.replace(/ --require \S*war-hook2?\.cjs/g,"").replace("--max-old-space-size=6144","--max-old-space-size=6144 --require /home/user/t1820/pick-hook3.cjs");
no+=" --require /home/user/t1804/war-hook2.cjs"; p.env.T1804_OUT=R+"/war.json"; p.env.T1804_AT="150,200,250"; p.env.T1815_OUT=R+"/pick.json";
delete p.env.T1820_WARRIOR_MIN; delete p.env.T1815_FORGE_FIRE_ONCE;
if(A!=="a") p.env.T1820_WARRIOR_MIN="1"; if(A==="c") p.env.T1815_FORGE_FIRE_ONCE="1";
p.env.NODE_OPTIONS=no; fs.writeFileSync(f,JSON.stringify(p,null,1)); console.log(A,p.days,p.cuts,p.env.T1820_WARRIOR_MIN,p.env.T1815_FORGE_FIRE_ONCE);'
cd /home/user/wt-farm && TMPDIR=$R/tmp exec node scripts/t1308-long-run.js --resume "$O"

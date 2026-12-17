#!/usr/bin/env bash
# T1871 — ㉠ 날 100 체크포인트 → 250 · 팔 d(T1815 홀로) · m(가짜 통나무 10 · 광산1) · n(가짜 쌀 40 · 가장 큰 마을) · bm(T1820 + m) · z(끔 · 관찰기 무변 확인 · 날 150) · 훅 pick-hook4 + war-hook2(날 200 · 250)
ARM=$1; B=/home/user/t1804/nocap/run; R=/home/user/t1871/$ARM; O=$R/run
mkdir -p "$O" $R/tmp; cp -a "$B/ck" "$O/"; cp "$B/progress.json" "$O/progress.json"
ARM=$ARM O=$O R=$R node -e '
const fs=require("fs"),f=process.env.O+"/progress.json",p=JSON.parse(fs.readFileSync(f)),A=process.env.ARM,R=process.env.R;
p.dir=process.env.O; p.tag=A; p.ck=100; p.done=false; p.tries=0; p.days=250; p.segs=p.segs.filter(s=>s.to<=100); delete p.ended;
let no=p.env.NODE_OPTIONS.replace(/ --require \S*war-hook2?\.cjs/g,"").replace("--max-old-space-size=6144","--max-old-space-size=6144 --require /home/user/t1871/pick-hook4.cjs");
no+=" --require /home/user/t1804/war-hook2.cjs"; p.env.T1804_OUT=R+"/war.json"; p.env.T1804_AT="150,200,250"; p.env.T1815_OUT=R+"/pick.json";
delete p.env.T1820_WARRIOR_MIN; delete p.env.T1815_FORGE_FIRE_ONCE;
delete p.env.T1871_FAKE; if(A==="d") p.env.T1815_FORGE_FIRE_ONCE="1"; if(A==="w"||A==="bm") p.env.T1871_FAKE="char"; if(A==="m0") p.env.T1871_FAKE="wood0"; if(A==="n") p.env.T1871_FAKE="rice"; if(A==="bm") p.env.T1820_WARRIOR_MIN="1"; if(A==="z"){p.days=150;p.env.T1804_AT="150";}
p.env.NODE_OPTIONS=no; fs.writeFileSync(f,JSON.stringify(p,null,1)); console.log(A,p.days,p.cuts,p.env.T1820_WARRIOR_MIN,p.env.T1815_FORGE_FIRE_ONCE,p.env.T1871_FAKE);'
cd /home/user/wt-farm && TMPDIR=$R/tmp exec node scripts/t1308-long-run.js --resume "$O"

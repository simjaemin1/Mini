#!/bin/bash
# T1772 — 하루가 느려져(끔 마디 852 → 926 = 52분 어림) 926 → 1,000 을 963 에서 한 번 더 끊는다: 체크포인트 926 에서 멈춘 팔의 progress.json cuts 에 963 을 넣고 --resume
set -eu
A=$1
node -e 'const fs=require("fs"),f="/tmp/t1772/'$A'/progress.json",p=JSON.parse(fs.readFileSync(f));p.cuts=[250,500,730,852,926,963,1000];p.tries=0;fs.writeFileSync(f,JSON.stringify(p,null,1));'
cd /home/user/s5wt && SBC_HOOK=1 node scripts/t1308-long-run.js --resume /tmp/t1772/$A >> /tmp/t1772/$A.out 2>&1

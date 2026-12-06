#!/bin/bash
# T1736 B — A 의 날 200 체크포인트(ck/)를 새 폴더로 떠서 새 프로세스로 잇는다.
#   손잡이를 바꿀 자리 = B/progress.json 의 env(--resume 은 부르는 쪽 env 를 버리고 이것만 쓴다 · 손잡이는 모듈 상수라 새 아이 프로세스면 선다).
#   이 판은 env 를 안 바꿨다(대조).
set -eu
cd /home/user/bg
mkdir -p /tmp/t1736/B && cp -r /tmp/t1736/A/ck /tmp/t1736/B/ck
cp /tmp/t1736/A/seg-0.json.sbc.json /tmp/t1736/A/seg-0.json.t740.json /tmp/t1736/B/
node -e 'const fs=require("fs");const p=JSON.parse(fs.readFileSync("/tmp/t1736/A/progress.json"));p.dir="/tmp/t1736/B";p.tag="b";p.ck=200;p.tries=0;p.segs=p.segs.filter(s=>s.from===0);fs.writeFileSync("/tmp/t1736/B/progress.json",JSON.stringify(p,null,1));'
SBC_HOOK=1 node scripts/t1308-long-run.js --resume /tmp/t1736/B

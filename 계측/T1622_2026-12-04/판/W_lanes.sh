#!/bin/sh
# T1622 — 두 줄로 나눈 것(23:05)은 OOM(몸 ∞ · 스폰 NPC 3,400+ — 판 하나 3.7 GB)으로 줄 B 판이 날 367 에 죽어 되돌림(23:30).
#   하나씩: 지금 판(W_rec_1020 · chain W.json · stop_W.json) 끝 → W4.json = 1020 끔 → 7 권고 → 7 끔 → 42 권고 → 42 끔(짝이 먼저 차도록).
cd "$(dirname "$0")" || exit 1
n(){ node -e 'try{const s=require("./"+process.argv[1]);console.log(s.done.length)}catch(e){console.log(0)}' "$1"; }
while [ "$(n status_W.json)" -lt 1 ]; do sleep 60; done
node chain.js W4.json 1 > W4.chain.out 2>&1
touch W.done

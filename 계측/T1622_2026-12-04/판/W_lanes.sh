#!/bin/sh
# T1622 — 전쟁 판이 날 500 뒤 하루 11날로 느려져(판당 ≈ 14시간) 두 줄로 나눔(12-04 23:05 UTC).
#   줄 A = 지금 판(W_rec_1020 · chain W.json · stop_W.json 으로 다음 판 안 띄움) 끝 → W3.json(42 권고 · 1020 끔)
#   줄 B = W2.json(7 끔 · 7 권고 · 42 끔) — 이미 띄움(oom_score_adj 1000 — OOM 이면 새 판이 먼저 죽는다)
#   셋 다 끝나면 W.done. 판 끝 여부는 status_W*.json 의 done 수로 본다.
cd "$(dirname "$0")" || exit 1
n(){ node -e 'try{const s=require("./"+process.argv[1]);console.log(s.done.length)}catch(e){console.log(0)}' "$1"; }
while [ "$(n status_W.json)" -lt 1 ]; do sleep 60; done
( echo 1000 > /proc/self/oom_score_adj; exec node chain.js W3.json 1 > W3.chain.out 2>&1 )
while [ "$(n status_W2.json)" -lt 3 ] || pgrep -f "chain.js W2" >/dev/null; do sleep 60; done
touch W.done

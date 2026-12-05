#!/bin/bash
# T1622 감시 — 끝 표시 · 판 끝(rc) · 큐 멈춤만 한 줄씩 낸다
D=/home/claude/durango-mini/계측/T1622_2026-12-04; S=$D/.watch_seen; touch $S
while true; do
  for f in 판/B.done Q.done BL.done 판/W.done; do [ -f $D/$f ] && ! grep -qx "F $f" $S && { echo "F $f" >> $S; echo "끝: $f"; }; done
  for st in $D/판/status_B.json $D/판/status_W.json $D/판/status_W2.json $D/판/status_W3.json $D/판/status_W4.json $D/판/status_W5.json; do [ -f $st ] || continue
    node -e 'const s=require(process.argv[1]);for(const d of s.done)console.log("R "+d.tag+" rc="+d.rc+" "+d.wallS+"s")' $st 2>/dev/null | while read l; do grep -qxF "$l" $S || { echo "$l" >> $S; echo "판 $l"; }; done; done
  n=$(pgrep -fc "chain.js|Q.sh|BL.sh|W_after.sh|W_lanes.sh|server-baseline|상성.js|쫓음.js|봇2.js")
  [ "$n" = 0 ] && ! [ -f $D/판/W.done ] && { echo "멈춤: 큐 프로세스 0 (uptime $(uptime -p))"; exit 1; }
  [ -f $D/판/W.done ] && exit 0
  sleep 60
done

#!/bin/bash
# T2497 — 가을 · 여름 · 가을 · 여름 60분 판을 하나씩(끝난 판은 건너뜀)
D=$(cd "$(dirname "$0")" && pwd); W=/home/user/w
bash $D/one.sh autumn $W/autumn-cap.db 240; bash $D/one.sh summer $W/summer-cap.db 100; bash $D/one.sh autumn2 $W/autumn-cap.db 240; bash $D/one.sh summer2 $W/summer-cap.db 100; touch /home/user/t2497/four.done

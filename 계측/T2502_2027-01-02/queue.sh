#!/bin/bash
# T2502 — 판 여덟을 하나씩(끝난 판은 건너뜀) · 겨울은 임업2 까지 네 손님 · 끝 둘은 옛 판틀 대조(guest100)
D=$(cd "$(dirname "$0")" && pwd); W=$HOME/w; O=계측/T2493_2027-01-01/guest100.js; F=임업1,어촌1,광산4,임업2
bash $D/one.sh spring none 0; bash $D/one.sh autumn $W/autumn-cap.db 240; G=$F bash $D/one.sh winter $W/winter-cap.db 319; bash $D/one.sh summer $W/summer_r-cap.db 100
bash $D/one.sh autumn2 $W/autumn-cap.db 240; G=$F bash $D/one.sh winter2 $W/winter-cap.db 319
JS=$O bash $D/one.sh autumnold $W/autumn-cap.db 240; G=$F JS=$O bash $D/one.sh winterold $W/winter-cap.db 319
touch /home/user/t2502/queue.done

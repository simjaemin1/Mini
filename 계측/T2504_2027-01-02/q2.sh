#!/bin/bash
# [T2504] 짝 판 뒤에 이어: 빈 상자에서 광산4 넷째 짝 셋 · 맨 먼저 짝 둘 → 겨울 60분 판 둘(guest101 · 네 손님, 광산4 셋째 = T2502 꼴 / 넷째)
D=$(cd "$(dirname "$0")" && pwd); N=/home/user/w/now; F=/home/user/Mini
while pgrep -f "duo.sh e 1 5" >/dev/null; do sleep 3; done
P=g CAP=2.2 G=임업1,어촌1,임업2,광산4 bash $D/pair.sh 1 3 old=$N fix=$F
P=h G=광산4,임업2,임업1 bash $D/pair.sh 1 2 old=$N fix=$F
cd $F; for x in w1=임업1,어촌1,광산4,임업2 w2=임업1,어촌1,임업2,광산4; do JS=계측/T2502_2027-01-02/guest101.js G=${x#*=} CAP=60 bash $D/run.sh ${x%%=*} /home/user/w/win.db 319 </dev/null >/home/user/w/${x%%=*}.log 2>&1; rm -f /home/user/t2504/run-${x%%=*}/*.db /home/user/t2312w/*-t2504${x%%=*}.db*; done; echo 줄 끝

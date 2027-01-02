#!/bin/bash
# T2502 — queue.sh 가 다 끝난 뒤 한 판 더: 겨울 · 새 판틀 · T2500 과 같은 세 손님 차례(광산4 가 맨 먼저 들어옴 · 제 마을 광석 길 답이 일찍 오는 꼴)
D=$(cd "$(dirname "$0")" && pwd); while [ ! -f /home/user/t2502/queue.done ]; do sleep 5; done
G=광산4,임업2,임업1 bash $D/one.sh winter3 $HOME/w/winter-cap.db 319; touch /home/user/t2502/extra.done

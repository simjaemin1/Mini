#!/bin/bash
# 날 130: A 멈추고 ck 남김 → C(㉢) 띄움 · N 은 ck 130 을 복사해 두고 계속
cd /home/user/Mini
( until grep -q "마디 130 →" /dev/shm/t2284/N/progress.txt 2>/dev/null; do sleep 15; done; cp -r /dev/shm/t2284/N/ck /dev/shm/t2284/ck130-N; echo "$(date +%T) N ck130 복사" >> /home/user/t2284/stop.log ) &
/home/user/t2284/stopat.sh A 130
bash 계측/T2284_2026-12-18/run284.sh C 280 '{"T2284_TREE_F":"6.5"}'
echo "$(date +%T) C 띄움" >> /home/user/t2284/stop.log
wait

#!/bin/bash
# 두 줄씩: 켬 · 가짜 일
for s in 1020 7 42; do
  /home/user/t2005/sbc2.sh on$s $s 41000 T2005_RADIUS_GROW=1 &
  /home/user/t2005/sbc2.sh fake$s $s 43000 OBS92_FAKE=rice &
  wait
done
echo ALLDONE > /home/user/t2005/queue.done

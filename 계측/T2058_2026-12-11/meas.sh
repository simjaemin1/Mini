#!/bin/bash
# 끔(T2019 기본만) ↔ 켬(T2040+T2058) 세 번씩 · 켬은 데운 뒤 읽는 판
cd /home/user/dist
L=/tmp/t2009/fj/.dist-cache/dist-cache.log
ON='{"T2040_SEED_CACHE":"1","T2058_TILE_MEMO":"1"}'
FJ_ENV="$ON" node /root/t2009/fj/firstjoin.js /home/user/dist m58warm > /dev/null 2>&1
for i in 1 2 3; do
  for arm in off on; do
    if [ $arm = on ]; then E="$ON"; else E='{}'; fi
    n0=$(wc -l < $L)
    FJ_ENV="$E" node /root/t2009/fj/firstjoin.js /home/user/dist m58$arm$i > /root/t2058/m58$arm$i.out 2>&1
    echo "== $arm$i $(grep RESULT /root/t2058/m58$arm$i.out)" >> /root/t2058/meas.txt
    tail -n +$((n0+1)) $L >> /root/t2058/meas.txt
  done
done
ls -la /tmp/t2009/fj/.dist-cache/ >> /root/t2058/meas.txt
echo done >> /root/t2058/meas.txt

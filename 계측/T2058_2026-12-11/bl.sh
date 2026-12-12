#!/bin/bash
cd /home/user/dist
B=계측/서버기준선_2026-12-09_radius.json
rm -f /tmp/durango-dist-cache/tile-*
for arm in w r off; do
  if [ $arm = off ]; then E=""; else E="T2040_SEED_CACHE=1 T2058_TILE_MEMO=1"; fi
  env $E node scripts/server-baseline-check.js $B --vclock --plan 1020:400 > /root/t2058/bl-$arm.log 2>&1
  echo "$arm rc=$?" >> /root/t2058/bl.txt
  tail -n 12 /tmp/durango-dist-cache/dist-cache.log > /root/t2058/bl-$arm.cache.txt
done
echo done >> /root/t2058/bl.txt

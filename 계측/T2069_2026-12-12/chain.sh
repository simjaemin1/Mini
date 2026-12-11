#!/bin/bash
cd /home/user/dist
B=계측/서버기준선_2026-12-09_bandit.json
for arm in write read off; do
  if [ $arm = off ]; then export T2040_SEED_CACHE=0 T2058_TILE_MEMO=0; fi
  s=$(date +%s)
  node scripts/server-baseline-check.js $B --vclock --plan 1020:400 > /root/t2069/gate/sbc-$arm.txt 2>&1
  echo "$arm rc=$? sec=$(( $(date +%s)-s ))" >> /root/t2069/gate/chain.done
  cp /tmp/durango-dist-cache/dist-cache.log /root/t2069/gate/log-after-$arm.txt
done

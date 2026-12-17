#!/bin/bash
# T2245 실제 시계 넷: 끔 둘 · 켬 둘 — 모두 T2226 a 판 t0(1797193039699)에 못 박음
T0=1797193039699
cd /home/user/t2226rc
for arm in o1 o2 n1 n2; do
  case $arm in o*) K='"T2216_RING_FAR":"16","T2154_SIDE_SITES":"0"';; n*) K='"T2216_RING_FAR":"80","T2154_SIDE_SITES":"1"';; esac
  NOW=$(date +%s%3N); SH=$((T0-NOW))
  echo "$(date) start $arm shift $SH" >> chain245.log
  env RUN_CAP_MIN=20 RUN_CLOSES=4 RUN_AFTER2=200 LOC_ENV="{$K,\"E2E_NOW_SHIFT_MS\":\"$SH\"}" node run.js /dev/shm/t2245w $arm /dev/shm/t2226rc-src/ck/w.db > $arm.out 2>&1
  echo "$(date) end $arm rc $?" >> chain245.log
  sleep 5
done
touch chain245.done

#!/bin/bash
# run.sh <태그> <날> [추가 sbc 인자...] — ring 정본 조건 1020 · 관찰기 obs00
T=$1; D=$2; shift 2
cd /home/user/Mini
rm -f /home/user/t2300/$T.done
OBS=/home/user/Mini/계측/T2300_2026-12-18/obs00.cjs
TMPDIR=/dev/shm/t2300 OBS00_OUT=/home/user/t2300/$T.obs.json NODE_OPTIONS="--require $OBS" \
  node scripts/server-baseline-check.js 계측/서버기준선_2026-12-14_ring.json --seeds 1020 --days $D "$@" > /home/user/t2300/$T.log 2>&1
echo $? > /home/user/t2300/$T.done

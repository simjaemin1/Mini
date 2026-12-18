#!/bin/bash
# arm4.sh <태그> <날> [env...] — ring 정본 조건 1020 · 가상 시계 · 운영 하루(VILLAGE_DAY_MS=1440000) · 관찰기 obs00 · --make 로 날 지문을 남긴다
T=$1; D=$2; shift 2
cd /home/user/Mini; rm -f /home/user/t2300/$T.done
env "$@" VILLAGE_DAY_MS=1440000 TMPDIR=/dev/shm/t2300 OBS00_OUT=/home/user/t2300/$T.obs.json NODE_OPTIONS="--require /home/user/Mini/계측/T2300_2026-12-18/obs00.cjs" \
  node scripts/server-baseline-check.js --make /home/user/t2300/$T.base.json --seeds 1020 --days $D --vclock > /home/user/t2300/$T.log 2>&1
echo $? > /home/user/t2300/$T.done

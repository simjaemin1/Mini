#!/bin/bash
# arm.sh <태그> <시드> <날> [env...] — ring 정본 조건 + 가상 시계 + 운영 하루 · 관찰기 obs00 · --make 로 날 지문
T=$1; S=$2; D=$3; shift 3
cd /home/user/Mini; rm -f /home/user/t2302/$T.done
env "$@" VILLAGE_DAY_MS=1440000 TMPDIR=/dev/shm/t2302 OBS00_OUT=/home/user/t2302/$T.obs.json NODE_OPTIONS="--require /home/user/Mini/계측/T2300_2026-12-18/obs00.cjs" \
  node scripts/server-baseline-check.js --make /home/user/t2302/$T.base.json --seeds $S --days $D --vclock > /home/user/t2302/$T.log 2>&1
echo $? > /home/user/t2302/$T.done

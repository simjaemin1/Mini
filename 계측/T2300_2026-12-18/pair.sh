#!/bin/bash
# pair.sh <태그> [env...] — t969 판 자 그대로(t577 · 시드 42 · 61날 · VILLAGE_CARAVAN_MAX=0 · T400_BUILD_ACT=0) 벽 · 가상 두 판 나란히 + 만남 관찰기 + obs00
T=$1; shift
cd /home/user/Mini
D=/dev/shm/t2300/$T; rm -rf $D; mkdir -p $D/w $D/v; rm -f /home/user/t2300/$T.done
H=/home/user/Mini/계측/T2300_2026-12-18
for k in w v; do
  if [ $k = v ]; then VC="--require /home/user/Mini/scripts/t745-vclock.js"; VE="T745_VCLOCK=1"; else VC=""; VE="T2300_X=1"; fi
  env "$@" $VE CENTRAL_URL=http://localhost:1 VILLAGE_CARAVAN_MAX=0 T400_BUILD_ACT=0 T577_DIR=$D/$k T577_TAG=base T577_PAR=1 TMPDIR=/dev/shm/t2300 \
    MEET_OUT=$D/$k/meet.jsonl OBS00_OUT=$D/$k/obs00.json \
    NODE_OPTIONS="--require $H/meet-hook.cjs --require $H/obs00.cjs $VC" \
    node scripts/t577-server-run.js 61 42 > $D/$k/run.out 2>&1 &
done
wait
echo ok > /home/user/t2300/$T.done

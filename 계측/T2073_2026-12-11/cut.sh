#!/bin/bash
# T2073 판틀 — 켬(또는 끔) 1020 t1308 · bash cut.sh <이름> <cuts> [ARM=2]   예: cut.sh U 90 · cut.sh K 60,90
N=$1; CUTS=$2; ARM=${3:-2}; R=/tmp/t2073/$N
cd /home/user/bg; rm -rf $R; mkdir -p $R
[ "$ARM" != 0 ] && export T1625_KNOWN_WORLD=$ARM
export VILLAGE_CARAVAN_MAX=0 T400_BUILD_ACT=0 T745_VCLOCK=1 T1625_OBS_OUT=$R/obs.json
export NODE_OPTIONS="--max-old-space-size=4096 --require /home/user/bg/scripts/t1253-fp-hook.js --require /home/user/bg/scripts/t1626-long-observe.cjs"
node scripts/t1308-long-run.js ${CUTS##*,} 1020 --cuts $CUTS --dir $R --tag $N > $R.out 2>&1; echo "rc=$?" >> $R.out

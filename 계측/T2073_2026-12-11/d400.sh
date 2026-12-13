#!/bin/bash
# 날 400 세계 저장 크기 · ms — bash d400.sh <이름> <ARM 0|2>
N=$1; ARM=$2; R=/tmp/t2073/$N
cd /home/user/bg; rm -rf $R; mkdir -p $R
[ "$ARM" != 0 ] && export T1625_KNOWN_WORLD=$ARM
export VILLAGE_CARAVAN_MAX=0 T400_BUILD_ACT=0 T745_VCLOCK=1 T2073_PROBE_OUT=$R/p T2073_PROBE_META=1
export NODE_OPTIONS="--max-old-space-size=6144 --require /home/user/bg/scripts/t2073-probe.cjs"
node scripts/t1308-long-run.js 400 1020 --every 400 --dir $R --tag $N > $R.out 2>&1; echo "rc=$?" >> $R.out

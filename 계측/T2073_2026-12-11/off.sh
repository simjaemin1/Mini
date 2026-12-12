#!/bin/bash
# 끔 저장 바이트 맞댐 — bash off.sh <이름> <코드 트리>
N=$1; TREE=$2; R=/tmp/t2073/$N
cd $TREE; rm -rf $R; mkdir -p $R
export VILLAGE_CARAVAN_MAX=0 T400_BUILD_ACT=0 T745_VCLOCK=1
unset T1625_KNOWN_WORLD
node scripts/t1308-long-run.js 12 1020 --cuts 10 --dir $R --tag $N > $R.out 2>&1; echo "rc=$?" >> $R.out

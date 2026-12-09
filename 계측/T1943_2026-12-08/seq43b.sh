#!/bin/bash
# T1943 이어: (seq43 이 시한에 죽었으면) 시드 42 다시 → 켬 기준선
R=/home/user/t1933; W=/home/user/wt; L=$R/seq43.log; D=$R/d30
job() { local n=$1 seed=$2 port=$3; shift 3; echo "start $n $(date -u +%T)" >> $L
  ( cd $W && env "$@" T1278_ROOT=$W T1294_SEED=$seed T577_PORT_BASE=$port node scripts/t1294/run.cjs $D/$n 30 > $D/$n.log 2>&1 ); local rc=$?
  rm -rf $D/$n/server; echo "done $n rc=$rc $(date -u +%T)" >> $L; }
if ! grep -q "^== 42" $L; then
  rm -rf $D/off-42 $D/on-42
  job off-42 42 48100 T1467_STILL=0 & job on-42 42 48200 X=1 & wait
  echo "== 42" >> $L; python3 $R/tools/cmp30.py $D/off-42 $D/on-42 >> $L 2>&1
fi
cd $W && SBC_TMP_OWN=1 timeout 3600 node scripts/server-baseline-check.js 계측/서버기준선_2026-12-08_seen.json --vclock --plan 1020:400 > $R/sbc43-on.log 2>&1; echo RC=$? >> $R/sbc43-on.log
echo "sbc on 끝 $(date -u +%T)" >> $L

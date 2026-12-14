#!/bin/bash
# T1943 차례: 끔 기준선 끝 기다림 → 30날 × 세 시드(끔 · 켬 둘 나란히) → 켬 기준선 → 로컬 꼴 셋
R=/home/user/t1933; W=/home/user/wt; L=$R/seq43.log; D=$R/d30
until grep -q "^RC=" $R/sbc43-off.log; do sleep 20; done; echo "sbc off 끝 $(date -u +%T)" >> $L
mkdir -p $D
job() { local n=$1 seed=$2 port=$3; shift 3; echo "start $n $(date -u +%T)" >> $L
  ( cd $W && env "$@" T1278_ROOT=$W T1294_SEED=$seed T577_PORT_BASE=$port node scripts/t1294/run.cjs $D/$n 30 > $D/$n.log 2>&1 ); local rc=$?
  rm -rf $D/$n/server; echo "done $n rc=$rc $(date -u +%T)" >> $L; }
for s in 1020 7 42; do
  job off-$s $s 48100 T1467_STILL=0 & job on-$s $s 48200 X=1 & wait
  echo "== $s" >> $L; python3 $R/tools/cmp30.py $D/off-$s $D/on-$s >> $L 2>&1
done
cd $W && SBC_TMP_OWN=1 timeout 3600 node scripts/server-baseline-check.js 계측/서버기준선_2026-12-08_seen.json --vclock --plan 1020:400 > $R/sbc43-on.log 2>&1; echo RC=$? >> $R/sbc43-on.log
echo "sbc on 끝 $(date -u +%T)" >> $L
for a in "o43 T1467_STILL=0" "n43" "w43 T1415_WAKEQ=1"; do
  set -- $a; bash $R/tools/both.sh "$@"; rm -f $R/$1/w.db $R/$1/w.db-wal $R/$1/w.db-shm; echo "arm $1 끝 $(date -u +%T)" >> $L
done
echo ALLDONE >> $L

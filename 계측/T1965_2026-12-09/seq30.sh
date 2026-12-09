#!/bin/bash
# T1965 30날 날 지문: `T1903_SNAP_CHEAP=1` ↔ 미설정(=2) 둘 나란히 · 1020 원자 모드(T1294_PRELOAD=t1965-atomic.cjs) 한 쌍 + 1020 · 7 · 42
W=/home/user/Mini; D=/tmp/t1965/d30; L=/tmp/t1965/seq30.log; C=$W/계측/T1965_2026-12-09; mkdir -p $D
job() { local n=$1 seed=$2 port=$3; shift 3; echo "start $n $(date -u +%T)" >> $L
  ( cd $W && env "$@" T1278_ROOT=$W T1294_SEED=$seed T577_PORT_BASE=$port node scripts/t1294/run.cjs $D/$n 30 > $D/$n.log 2>&1 ); local rc=$?
  rm -rf $D/$n/server; echo "done $n rc=$rc $(date -u +%T)" >> $L; }
job one-a1020 1020 48100 T1903_SNAP_CHEAP=1 T1294_PRELOAD=$C/t1965-atomic.cjs & job two-a1020 1020 48200 T1294_PRELOAD=$C/t1965-atomic.cjs & wait
echo "== atomic 1020" >> $L; python3 -I $C/cmp30.py $D/one-a1020 $D/two-a1020 >> $L 2>&1
for s in 1020 7 42; do
  job one-$s $s 48100 T1903_SNAP_CHEAP=1 & job two-$s $s 48200 X=1 & wait
  echo "== $s" >> $L; python3 -I $C/cmp30.py $D/one-$s $D/two-$s >> $L 2>&1
done
echo ALLDONE >> $L

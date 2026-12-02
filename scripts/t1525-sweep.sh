#!/bin/bash
# T1525 과제 4 — origin/main 일터(/home/user/t1525-main) 전수 -j 4 · 덩이 15 · 하네스마다 끝 표시(keep/<f>.out) · 다시 띄우면 끝난 하네스 건너뜀
W=/home/user/t1525-work; cd /home/user/t1525-main
now() { date -u +%FT%T; }
for c in $W/ch.[0-9][0-9]; do n=$(basename $c)
  L=""; for f in $(cat $c); do [ -f $W/keep/$f.out ] || L="$L $f"; done
  [ -z "$L" ] && continue
  echo "$(now) $n 시작 · 남은 $(echo $L | wc -w)" >> $W/drive.log; T0=$(date +%s)
  mkdir -p $W/tmp-$n; TMPDIR=$W/tmp-$n RUN_REGRESS_KEEP=$W/keep bash scripts/run-regress.sh -j 4 $L > $W/$n.$T0.log 2>&1
  echo "$(now) $n 끝 rc=$? 벽 $(( $(date +%s) - T0 ))초" >> $W/drive.log; rm -rf $W/tmp-$n; done
touch $W/all.done; echo "$(now) 다 끝남" >> $W/drive.log

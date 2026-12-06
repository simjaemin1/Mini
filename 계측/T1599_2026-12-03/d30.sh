#!/bin/bash
# T1599 30날 날 지문 — 끔 ↔ 값 5(같은 커밋 트리 · 시드 1020) + 값 5v verify 짧은 판. 쓰는 법: bash d30.sh smoke | pair | verify
R=/home/claude/durango-mini; H=${H:-26ee4cda95ebd0c94ce033bf1c6bdedb474052fb}; W=/tmp/wt1599; O=/tmp/t1599; mkdir -p $O; L=$O/log.txt
cd $R; [ -d $W ] || git worktree add -f $W $H >/dev/null 2>&1; ln -sfn $R/node_modules $W/node_modules
job() { local n=$1 days=$2 seed=$3 port=$4; shift 4
  echo "start $n $(date -u +%T)" >> $L
  ( cd $W && env "$@" T1278_ROOT=$W T1294_SEED=$seed T577_PORT_BASE=$port T1322_STAT=$O/$n-%p.stat.json node scripts/t1294/run.cjs $O/$n $days > $O/$n.log 2>&1 ); local rc=$?
  echo "done $n rc=$rc $(date -u +%T)" >> $L; }
case $1 in
  smoke) job smoke 2 1020 48300 T1498_AWAKE=5v ;;
  pair) ( job off-1020 30 1020 48100 X=1 ) & ( job aw5-1020 30 1020 48200 T1498_AWAKE=5 ) & wait
        echo "== aw5 1020" >> $L; python3 $R/계측/T1554_2026-12-02/cmp30.py $O/off-1020 $O/aw5-1020 >> $L 2>&1; touch $O/done-pair ;;
  verify) job v5-1020 ${2:-20} 1020 48400 T1498_AWAKE=5v
        echo "== v4 vs off (공통 날)" >> $L; python3 $R/계측/T1554_2026-12-02/cmp30.py $O/off-1020 $O/v5-1020 >> $L 2>&1; touch $O/done-verify ;;
esac

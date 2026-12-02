#!/bin/bash
L=/tmp/t1498b/log.txt; cd /home/claude/Mini; T=/tmp/t1322/tpl/tpl-t100.db; H=615c9a46c; HK=/home/claude/Mini/scripts/t1498-wheel-hook.cjs; D=/tmp/t1498b/d30
run() { local d=$1; shift; echo "start $d $(date -u +%T)" >> $L; T646_LEAD_S=726 T646_WINS=day node scripts/us-line.js run --dir /tmp/t1498b/r/$d "$@" > /tmp/t1498b/r/$d.txt 2>&1; echo "done $d rc=$? $(date -u +%T)" >> $L; }
# 자 판(보는 사람 0 · 관측 소켓 하나) — 끔 · 바퀴 ① · 바퀴 ①+② 번갈아 두 번
run ruler --tpl $T --n 2 --nolines --arm off=$H --arm one=$H:T1498_AWAKE=1 --arm two=$H:T1498_AWAKE=2
touch /tmp/t1498b/done-ruler
# 봇 여덟 판(보는 사람 있는 판) — 끔 · ① · ①+② (+ 바퀴 훅 = 색인 · 밀기 값)
run bots --tpl $T --n 1 --nolines --arm boff=$H:T646_PRELOAD=$HK,T1498_BOTS=8,T1498_WHEEL_OUT=/tmp/t1498b/wh-boff.jsonl,T1498_BOTS_LOG=/tmp/t1498b/bots-boff.log --arm bone=$H:T646_PRELOAD=$HK,T1498_BOTS=8,T1498_WHEEL_OUT=/tmp/t1498b/wh-baw1.jsonl,T1498_BOTS_LOG=/tmp/t1498b/bots-baw1.log,T1498_AWAKE=1 --arm btwo=$H:T646_PRELOAD=$HK,T1498_BOTS=8,T1498_WHEEL_OUT=/tmp/t1498b/wh-baw2.jsonl,T1498_BOTS_LOG=/tmp/t1498b/bots-baw2.log,T1498_AWAKE=2
run botsv --tpl $T --n 1 --nolines --arm bv=$H:T646_PRELOAD=$HK,T1498_BOTS=8,T1498_WHEEL_OUT=/tmp/t1498b/wh-bv.jsonl,T1498_BOTS_LOG=/tmp/t1498b/bots-bv.log,T1498_AWAKE=2v
touch /tmp/t1498b/done-bots
# 30날 날 지문 — 끔 ↔ 켬(같은 커밋 트리)
W=/tmp/wt1498; [ -d $W ] || git worktree add -f $W $H >/dev/null 2>&1; ln -sfn /home/claude/Mini/node_modules $W/node_modules
mkdir -p $D
job() { local n=$1 seed=$2 port=$3; shift 3
  echo "start $n $(date -u +%T)" >> $L
  ( cd $W && env "$@" T1278_ROOT=$W T1294_SEED=$seed T577_PORT_BASE=$port T1322_STAT=$D/$n-%p.stat.json node scripts/t1294/run.cjs $D/$n 30 > $D/$n.log 2>&1 ); local rc=$?
  rm -rf $D/$n/server; echo "done $n rc=$rc $(date -u +%T)" >> $L; }
( job off-1020 1020 48100 X=1 ) &
( job aw2-1020 1020 48200 T1498_AWAKE=2 ) &
wait
echo "== aw2 1020" >> $L; python3 /tmp/t1322/cmp30.py $D/off-1020 $D/aw2-1020 1020 >> $L 2>&1
touch /tmp/t1498b/done-d30a

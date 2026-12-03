#!/bin/bash
# T1554 µs 자 — 맨 판(T646_LEAD_S 안 줌 · T1544 가 main 에 들어옴) · 끔 · 값 1 · 값 3 번갈아 두 번 + 봇 여덟 판(끔 · 1 · 3) + 봇 3v verify.
R=/home/claude/durango-mini; cd $R; O=/tmp/t1554r; mkdir -p $O/r; L=$O/log.txt; T=/tmp/t1322/tpl/tpl-t100.db; H=e3c2f4dc3; HK=$R/scripts/t1498-wheel-hook.cjs
run() { local d=$1; shift; echo "start $d $(date -u +%T)" >> $L; T646_WINS=day node scripts/us-line.js run --dir $O/r/$d "$@" > $O/r/$d.txt 2>&1; echo "done $d rc=$? $(date -u +%T)" >> $L; }
B() { echo "$1=$H:T646_PRELOAD=$HK,T1498_BOTS=8,T1498_WHEEL_OUT=$O/wh-$1.jsonl,T1498_BOTS_LOG=$O/bots-$1.log${2:+,T1498_AWAKE=$2}"; }
case $1 in
  ruler) run ruler --tpl $T --n 2 --nolines --arm off=$H --arm one=$H:T1498_AWAKE=1 --arm three=$H:T1498_AWAKE=3; touch $O/done-ruler ;;
  bots) run bots --tpl $T --n 1 --nolines --arm "$(B boff)" --arm "$(B bone 1)" --arm "$(B bthree 3)"; touch $O/done-bots ;;
  botsv) run botsv --tpl $T --n 1 --nolines --arm "$(B bv 3v)"; touch $O/done-botsv ;;
esac

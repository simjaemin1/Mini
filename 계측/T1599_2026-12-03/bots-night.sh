#!/bin/bash
# T1599 µs 자 — 봇 20 판(보는 사람 있음 · 낮) · 값 4 ↔ 값 5 번갈아 n2 + 값 5v verify 판 하나. 쓰는 법: H=<커밋> bash bots.sh us | verify
R=/home/claude/durango-mini; cd $R; O=/tmp/t1599n; mkdir -p $O/r; L=$O/log.txt; T=/tmp/t1322/tpl/tpl-t100.db; H=${H:?커밋}; HK=$R/scripts/t1498-wheel-hook.cjs
run() { local d=$1; shift; echo "start $d $(date -u +%T)" >> $L; T646_WINS=night node scripts/us-line.js run --dir $O/r/$d "$@" > $O/r/$d.txt 2>&1; echo "done $d rc=$? $(date -u +%T)" >> $L; }
B() { echo "$1=$H:T646_PRELOAD=$HK,T1498_BOTS=20,T1498_WHEEL_OUT=$O/wh-$1.jsonl,T1498_BOTS_LOG=$O/bots-$1.log${2:+,T1498_AWAKE=$2}"; }
case $1 in
  us) run us --tpl $T --n 2 --nolines --arm "$(B four 4)" --arm "$(B five 5)"; touch $O/done-us ;;
  verify) run v --tpl $T --n 1 --nolines --arm "$(B v5 5v)"; touch $O/done-v ;;
esac

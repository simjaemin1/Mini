#!/bin/bash
L=/tmp/t1498/log.txt; cd /home/claude/Mini; T=/tmp/t1322/tpl/tpl-t100.db; HK=/home/claude/Mini/scripts/t1498-diag-hook.cjs
echo "start diag3 $(date -u +%T)" >> $L
T646_LEAD_S=450 T646_WINS=day node scripts/us-line.js run --dir /tmp/t1498/r/diag3 --tpl $T --n 1 --nolines --arm diag=08cb8a3bc:T646_PRELOAD=$HK,T1498_DIAG_OUT=/tmp/t1498/diag3.json > /tmp/t1498/r/diag3.txt 2>&1
echo "done diag3 rc=$? $(date -u +%T)" >> $L; touch /tmp/t1498/done-diag3

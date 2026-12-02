#!/bin/bash
L=/tmp/t1498/log.txt; cd /home/claude/Mini; T=/tmp/t1322/tpl/tpl-t100.db
echo "start bare $(date -u +%T)" >> $L
T646_WINS=day node scripts/us-line.js run --dir /tmp/t1498/r/bare --tpl $T --n 1 --nolines --arm main=08cb8a3bc > /tmp/t1498/r/bare.txt 2>&1
echo "done bare rc=$? $(date -u +%T)" >> $L
echo "start late $(date -u +%T)" >> $L
T646_LEAD_S=450 T646_WINS=day node scripts/us-line.js run --dir /tmp/t1498/r/late --tpl $T --n 1 --nolines --arm main=08cb8a3bc > /tmp/t1498/r/late.txt 2>&1
echo "done late rc=$? $(date -u +%T)" >> $L; touch /tmp/t1498/done-bare

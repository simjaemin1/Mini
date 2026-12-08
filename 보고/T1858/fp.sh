#!/bin/bash
# fp.sh <worktree> <tag> [env...]  — 200날 1020 지문
WT=$1; TAG=$2; shift 2; cd $WT; s=$(date +%s)
env T1420_EQ=1 T1420_FP=/tmp/t1858/fp/$TAG.json T17_JSON=/tmp/t1858/fp/$TAG.t17.json "$@" node scripts/t17-metrics.js 200 1020 > /tmp/t1858/fp/$TAG.out 2>&1
echo "done $? $(( $(date +%s)-s ))s" > /tmp/t1858/fp/$TAG.done

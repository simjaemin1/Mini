#!/bin/bash
WT=$1; TAG=$2; shift 2; cd $WT; s=$(date +%s)
env T1420_EQ=1 T1420_FP=/tmp/t1858/fp/$TAG.json "$@" node scripts/t17-metrics.js 60 1020 > /tmp/t1858/fp/$TAG.out 2>&1
echo "done $? $(( $(date +%s)-s ))s" > /tmp/t1858/fp/$TAG.done

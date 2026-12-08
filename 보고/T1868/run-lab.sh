#!/bin/bash
# run.sh <tag> <seed> [env...]
TAG=$1; SEED=$2; shift 2; cd /tmp/t68on; s=$(date +%s)
env OBS_OUT=/tmp/t1868/lab/$TAG.json T17_JSON=/tmp/t1868/lab/$TAG.t17.json "$@" node -r /tmp/t1868/obs.cjs scripts/t17-metrics.js 800 $SEED > /tmp/t1868/lab/$TAG.out 2>&1
echo "done $? $(( $(date +%s)-s ))s" > /tmp/t1868/lab/$TAG.done

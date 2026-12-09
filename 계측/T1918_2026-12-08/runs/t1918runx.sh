#!/bin/bash
cd /home/user/Mini
tag=$1; shift; D=/tmp/t1918; rm -f $D/$tag.jsonl
env T1918_LED=$D/$tag.jsonl T1918_X=1 T1918_D0=140 T1918_D1=320 "$@" node -r ./계측/T1918_2026-12-08/t1918-ledger.cjs scripts/t17-metrics.js 320 42 > $D/$tag.log 2>&1
echo "EXIT $?" >> $D/$tag.log

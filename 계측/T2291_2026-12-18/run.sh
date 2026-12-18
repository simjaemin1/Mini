#!/bin/bash
# run.sh <tag> <harness file> <target ISO or 'now'>
tag=$1; f=$2; at=$3; L=/home/user/t2291/$tag.log; rm -f /home/user/t2291/$tag.done
cd /home/user/Mini
if [ "$at" = now ]; then sh=0; else sh=$(node -e "console.log(Date.parse('$at')-Date.now())"); fi
s=$(date +%s)
CLOCK_SHIFT_MS=$sh NODE_OPTIONS="--require /tmp/clockshift.js" timeout 3000 node $f > $L 2>&1; rc=$?
echo "rc=$rc sec=$(( $(date +%s)-s )) shift=$sh" >> $L; echo "$rc $(( $(date +%s)-s ))" > /home/user/t2291/$tag.done

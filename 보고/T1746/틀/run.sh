#!/bin/bash
ARM=$1; SEED=$2; DAYS=$3; shift 3
cd /home/user/Mini; s=$(date +%s)
env HK_ARM=$ARM HK_OUT=/tmp/t1746/y/$ARM.jsonl T17_JSON=/tmp/t1746/y/$ARM.t17.json LAB_SEEDCACHE=/tmp/t1642/seedcache.json T1617_WOOD_DAY=2 T1642_WOOD_SHARE=1 T1650_WOOD_VALUE=1 T1135_FUEL_EQ=1 T1135_REGROW_K=32 T1107_REGROW_K=32 T1710_FUEL_FOREST=1 "$@" node /tmp/t1746/lab16.js $DAYS $SEED > /tmp/t1746/y/$ARM.out 2>&1
echo "done $? $(( $(date +%s)-s ))s" > /tmp/t1746/y/$ARM.done

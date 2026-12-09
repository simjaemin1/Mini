#!/bin/bash
# lz.sh <seed> <def|zero> — 켬 기본 커밋 위 랩 800날 여덟 수
cd /tmp/w1935; sd=$1; a=$2; D=/tmp/t1935/n/lz; mkdir -p $D; X=""; [ "$a" = zero ] && X="T1929_FAMINE_MF=0"
env -u T1929_FAMINE_MF $X node scripts/t17-metrics.js 800 $sd > $D/$sd-$a.log 2>&1; echo "EXIT $?" >> $D/$sd-$a.log

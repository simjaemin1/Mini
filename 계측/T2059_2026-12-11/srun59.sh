#!/bin/bash
# T2059 판 하나: land1140 dfa64ab32 · 1020 미설정(도적 켬) · 400날 · leg59(맨 앞) + obs59
D=/home/user/t2053/t59; R=/home/user/t2053/L; cd $R; s=$(date +%s)
env T1815_FORGE_FIRE_ONCE=0 OBS25_ROOT=$R OBS49_OUT=$D/b.o59 OBS49_V='*' T2059_OUT=$D/b.leg T577_PORT_BASE=41000 NODE_OPTIONS="--require /home/user/t2053/leg59.cjs --require /home/user/t2053/obs59.cjs" node scripts/server-baseline-check.js 계측/서버기준선_2026-12-09_dry.json --vclock --plan 1020:400 > $D/b.txt 2>&1
echo "done $? $(( $(date +%s)-s ))s" > $D/b.done
d=$(grep -o "/tmp/sbc-[A-Za-z0-9]*" $D/b.txt | head -1); mkdir -p $D/sbc && cp $d/*.json $D/sbc/ 2>/dev/null; rm -rf "$d"

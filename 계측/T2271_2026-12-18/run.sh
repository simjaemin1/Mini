#!/bin/bash
# T2271 판 하나 — 사용: run.sh <팔 off|on|fake> <시드> <포트 띠>
arm=$1; seed=$2; port=$3; R=/home/user/Mini; D=$R/계측/T2271_2026-12-18; O=/tmp/t2271; cd $R
export T1999_OBS_OUT=$O/obs-$arm T1999_SW_OUT=$O/sw-$arm T577_PORT_BASE=$port
export NODE_OPTIONS="--require $D/obs.cjs --require $D/sw.cjs"
unset T2015_PICK_NOCAP T2004_FAKE
[ "$arm" = on ] && export T2015_PICK_NOCAP=1
[ "$arm" = fake ] && export T2004_FAKE=rice
node scripts/server-baseline-check.js 계측/서버기준선_2026-12-14_ring.json --vclock --plan $seed:400 --par 1 > $O/$arm-$seed.txt 2>&1
echo "rc=$?" >> $O/$arm-$seed.txt
d=$(grep -o '판 /tmp/sbc-[A-Za-z0-9]*' $O/$arm-$seed.txt | head -1 | sed "s#^판 ##")
[ -n "$d" ] && { cp $d/sbc-$seed.json $O/sbc-$arm-$seed.json 2>/dev/null; cp $d/sbc-$seed.fd-deaths.json $O/fd-$arm-$seed.json 2>/dev/null; rm -f $d/*.db*; }

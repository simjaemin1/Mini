#!/bin/bash
# run.sh <이름> <시드> <포트> [env ...]
cd /home/user/Mini; a=$1; sd=$2; pb=$3; shift 3; O=/home/user/t2100/$a; mkdir -p $O
export NODE_OPTIONS="--require /home/user/Mini/계측/T2091_2026-12-12/t2091-obs.cjs"; export T2082_OUT=$O/obs T577_PORT_BASE=$pb
for kv in "$@"; do export "$kv"; done
s=$(date +%s); node scripts/server-baseline-check.js 계측/서버기준선_2026-12-09_bandit.json --vclock --plan $sd:400 > $O/sbc.log 2>&1; echo "RC=$? $(( $(date +%s)-s ))s" >> $O/sbc.log
d=$(grep -o '판 /tmp/sbc-[A-Za-z0-9]*' $O/sbc.log | head -1 | cut -c3-); cp $d/sbc-$sd.json $d/check.json $d/sbc-$sd.fd-deaths.json $O/ 2>/dev/null; rm -rf $d; echo CPD >> $O/sbc.log

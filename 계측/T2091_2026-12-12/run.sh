#!/bin/bash
# run.sh <이름> <시드> <포트> <econoff|on|healthoff>
cd /home/user/Mini; a=$1; O=/home/user/t2091/$a; mkdir -p $O
export NODE_OPTIONS="--require /home/user/Mini/계측/T2091_2026-12-12/t2091-hook.cjs --require /home/user/Mini/계측/T2091_2026-12-12/t2091-obs.cjs"; export T2082_OUT=$O/obs T577_PORT_BASE=$3 T2091_HOOK_LOG=$O/hook.log
export T1518_FUEL_COLD=1 T1958_COLD_HOUSE=1.0 T1958_COLD_SHELTER=0 T2078_NPC_CLOTH_WARM=1 T2045_COLD_OVER=1
case $4 in econoff) export T2091_ECON_OFF=1;; healthoff) export T2091_HEALTH_OFF=1;; esac
s=$(date +%s); node scripts/server-baseline-check.js 계측/서버기준선_2026-12-09_bandit.json --vclock --plan $2:400 > $O/sbc.log 2>&1; echo "RC=$? $(( $(date +%s)-s ))s" >> $O/sbc.log
d=$(grep -o '판 /tmp/sbc-[A-Za-z0-9]*' $O/sbc.log | head -1 | cut -c3-); cp $d/sbc-$2.json $d/check.json $d/sbc-$2.fd-deaths.json $O/ 2>/dev/null; rm -rf $d; echo CPD >> $O/sbc.log

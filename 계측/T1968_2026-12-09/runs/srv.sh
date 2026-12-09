#!/bin/bash
# srv.sh <seed> — T1968 ⓓᶠ 셋(T1457 + T1838 + T1769) 서버 famine 정본 판틀 400날 + 관찰기 t1894-srv
cd /tmp/w1958
sd=$1; O="--require /tmp/w1958/계측/T1894_2026-12-08/t1894-srv.cjs"
rm -f /tmp/t1968/srv/df3-$sd.jsonl; s=$(date +%s)
env -u T1518_FUEL_COLD -u T1929_FAMINE_MF T1457_NO_K_DEATH=1 T1838_HEALTH_NO_DEL=1 T1769_BIRTH_IN_K=1 T1894_SRV=/tmp/t1968/srv/df3-$sd.jsonl NODE_OPTIONS="$O" node scripts/server-baseline-check.js 계측/서버기준선_2026-12-09_famine.json --vclock --plan $sd:400 > /tmp/t1968/srv/df3-$sd.txt 2>&1
echo "EXIT $? $(( $(date +%s)-s ))s" >> /tmp/t1968/srv/df3-$sd.txt

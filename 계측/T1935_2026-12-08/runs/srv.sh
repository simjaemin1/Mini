#!/bin/bash
# srv.sh <arm d|df> — 서버 기준선 1020:400 견주기(land1117) + 관찰기 t1894-srv
cd /home/user/Mini
a=$1; X="T1457_NO_K_DEATH=1 T1838_HEALTH_NO_DEL=1 T1769_BIRTH_IN_K=1"; [ "$a" = df ] && X="$X T1929_FAMINE_MF=1"
rm -f /tmp/t1935/srv/$a.jsonl; s=$(date +%s)
env -u T1518_FUEL_COLD -u T1929_FAMINE_MF T1894_SRV=/tmp/t1935/srv/$a.jsonl NODE_OPTIONS="--require /home/user/Mini/계측/T1894_2026-12-08/t1894-srv.cjs" $X node scripts/server-baseline-check.js 계측/서버기준선_2026-12-08_land1117.json --vclock --plan 1020:400 > /tmp/t1935/srv/$a.txt 2>&1
echo "EXIT $? $(( $(date +%s)-s ))s" >> /tmp/t1935/srv/$a.txt

#!/bin/bash
# srv.sh <arm fake|df|off> <seed> — 서버 famine 정본 판틀 400날 + 관찰기 t1894-srv (+ 가짜 일 훅)
cd /home/user/Mini
a=$1; sd=$2; O="--require /home/user/Mini/계측/T1894_2026-12-08/t1894-srv.cjs"; X=""
[ "$a" = fake ] && { O="$O --require /home/user/Mini/계측/T1954_2026-12-09/t1954-fake.cjs"; X="T1954_FAKE=30 T1954_LOG=/tmp/t1954/srv/fake-$sd.log"; }
[ "$a" = df ] && X="T1457_NO_K_DEATH=1 T1838_HEALTH_NO_DEL=1"
rm -f /tmp/t1954/srv/$a-$sd.jsonl; s=$(date +%s)
env -u T1518_FUEL_COLD -u T1929_FAMINE_MF -u T1457_NO_K_DEATH -u T1838_HEALTH_NO_DEL T1894_SRV=/tmp/t1954/srv/$a-$sd.jsonl NODE_OPTIONS="$O" $X node scripts/server-baseline-check.js 계측/서버기준선_2026-12-09_famine.json --vclock --plan $sd:400 > /tmp/t1954/srv/$a-$sd.txt 2>&1
echo "EXIT $? $(( $(date +%s)-s ))s" >> /tmp/t1954/srv/$a-$sd.txt

#!/bin/bash
H=/home/user/bg/계측/T1927_2026-12-08; H2=/home/user/bg/계측/T1948_2026-12-09; H3=/home/user/bg/계측/T1971_2026-12-09
mkdir -p /tmp/t1987z/Zon; cd /home/user/wt1966
env T1964_DRY_LAND=0.72 T1948_FAKE=30:농촌3:rice:40 VILLAGE_WAR_LOG=1 T1987_ROUT_HOME=1 T1971_D0=370 T1971_D1=400 TMPDIR=/tmp/t1987z/Zon T577_PORT_BASE=46000 NODE_OPTIONS="--require $H/t1927-hook.cjs --require $H2/t1948-hook.cjs --require $H/t1901-bdt.cjs --require $H2/t1948-obs.cjs --require $H3/t1971-obs.cjs --require /home/user/bg/scripts/t1805-obs.cjs" \
  node scripts/server-baseline-check.js --make /tmp/t1987z/Zon.json --days 400 --seeds 1020 --vclock > /tmp/t1987z/Zon.out 2>&1
echo "RC=$?" >> /tmp/t1987z/Zon.out

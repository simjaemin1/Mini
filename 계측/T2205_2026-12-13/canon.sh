cd /home/user/dist && T2200_SNAP_NO_REACH=0 node scripts/server-baseline-check.js 계측/서버기준선_2026-12-12_four.json --vclock --plan 1020:400 > /home/user/t2205-logs/canon-off.log 2>&1 &
cd /home/user/t2205on && node scripts/server-baseline-check.js 계측/서버기준선_2026-12-12_four.json --vclock --plan 1020:400 > /home/user/t2205-logs/canon-on.log 2>&1 &
wait; echo DONE > /home/user/t2205-logs/canon.done

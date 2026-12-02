#!/usr/bin/env bash
# T1548 재기동 — 멱등. 상자가 다시 뜨면: bash /home/user/Mini/계측/T1548_2026-11-30/launch.sh   (4 레인 = 4 CPU)
O=/home/user/t1548-out; H=/home/user/Mini/계측/T1548_2026-11-30
mkdir -p $O/done $O/runs
pgrep -f "T1548_2026-11-30/lane.sh" >/dev/null || rm -f $O/lane-*.pid
cd /home/user/Mini
nohup bash $H/lane.sh A "u400nb 400 - 100,200,300 ENABLE_BANDITS=0" > $O/lane-A.out 2>&1 < /dev/null &
nohup bash $H/lane.sh B "c100nb400 400 100 100 ENABLE_BANDITS=0" > $O/lane-B.out 2>&1 < /dev/null &
nohup bash $H/lane.sh C "c200nb400 400 200 200 ENABLE_BANDITS=0" > $O/lane-C.out 2>&1 < /dev/null &
nohup bash $H/lane.sh D "c300nb400 400 300 300 ENABLE_BANDITS=0" > $O/lane-D.out 2>&1 < /dev/null &
sleep 2; echo "$(date -u +%FT%TZ) launch.sh head $(git -C /home/user/Mini rev-parse --short HEAD) lanes: $(ls $O/lane-*.pid 2>/dev/null | tr '\n' ' ')" >> $O/meta.txt

#!/usr/bin/env bash
# T1540 재기동 — 멱등(끝난 판은 건너뜀 · 살아 있는 레인은 그대로). 상자가 다시 뜨면 이것 하나: bash /home/user/t1540-out/launch.sh
O=/home/user/t1540-out; H=/home/user/t1540/계측/T1540_2026-11-30
mkdir -p $O/done $O/runs
pgrep -f "T1540_2026-11-30/lane.sh" >/dev/null || rm -f $O/lane-*.pid
cd /home/user/t1540
# 판 id · 날 · 끊는 날 · 덤프 날
nohup bash $H/lane.sh A "u230 230 - 50,100,150,200" "c200 230 200 200" > $O/lane-A.out 2>&1 < /dev/null &
nohup bash $H/lane.sh B "c100 130 100 100" "c50 80 50 50" > $O/lane-B.out 2>&1 < /dev/null &
nohup bash $H/lane.sh C "c150 180 150 150" > $O/lane-C.out 2>&1 < /dev/null &
nohup bash $H/lane.sh D "c100k0 130 100 100 T1308_KEEP=0" "c100k0b0 130 100 100 T1308_KEEP=0 T1445_BOOT_BOUND=0" > $O/lane-D.out 2>&1 < /dev/null &
nohup bash $H/lane.sh E "n12d 12 - 10" > $O/lane-E.out 2>&1 < /dev/null &
nohup bash $H/lane.sh F "n12c 12 - 10" > $O/lane-F.out 2>&1 < /dev/null &
nohup bash $H/lane.sh G "c200 230 200 200" > $O/lane-G.out 2>&1 < /dev/null &
nohup bash $H/lane.sh H "u125nb 125 - 100 ENABLE_BANDITS=0" "c100nb 125 100 100 ENABLE_BANDITS=0" > $O/lane-H.out 2>&1 < /dev/null &
sleep 2; echo "$(date -u +%FT%TZ) launch.sh head $(git -C /home/user/t1540 rev-parse --short HEAD) lanes: $(ls $O/lane-*.pid 2>/dev/null | tr '\n' ' ')" >> $O/meta.txt

#!/usr/bin/env bash
# T1558 재기동 — 멱등. 상자가 다시 뜨면: bash /home/user/Mini/계측/T1558_2026-12-02/launch.sh   (4 레인 = 4 CPU · 끝난 판은 건너뜀)
# K = ENABLE_BANDITS=1 T1544_BANDIT_SAVE=1 T1517_WAR_SNAP=1 · D = 손잡이 안 줌(도적은 기본 켬)
O=/home/user/t1558-out; H=/home/user/Mini/계측/T1558_2026-12-02
K="ENABLE_BANDITS=1 T1544_BANDIT_SAVE=1 T1517_WAR_SNAP=1"
mkdir -p $O/done $O/runs
pgrep -f "T1558_2026-12-02/lane.sh" >/dev/null || rm -f $O/lane-*.pid
cd /home/user/Mini
nohup bash $H/lane.sh A "u500k 500 - 100,200,300 $K" "c100d 300 100 100" > $O/lane-A.out 2>&1 < /dev/null &
nohup bash $H/lane.sh B "u500d 500 - 100,200,300" "c100k 300 100 100 $K" > $O/lane-B.out 2>&1 < /dev/null &
nohup bash $H/lane.sh C "c300k 500 300 300 $K" "c200d 400 200 200" > $O/lane-C.out 2>&1 < /dev/null &
nohup bash $H/lane.sh D "c300d 500 300 300" "c200k 400 200 200 $K" > $O/lane-D.out 2>&1 < /dev/null &
sleep 2; echo "$(date -u +%FT%TZ) launch.sh head $(git -C /home/user/Mini rev-parse --short HEAD) lanes: $(ls $O/lane-*.pid 2>/dev/null | tr '\n' ' ')" >> $O/meta.txt

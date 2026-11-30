#!/usr/bin/env bash
# T1524 한 줄 재기동 — 멱등(끝난 판은 건너뜀 · 살아 있는 레인은 그대로). 상자가 다시 뜨면 이것 하나. 부르는 곳: bash /home/user/t1524-out/launch.sh
O=/home/user/t1524-out; H=/home/user/t1524/계측/T1524_2026-11-28
mkdir -p $O/done $O/runs
# 부팅 뒤 묵은 pid 파일 지움(이 판의 lane.sh 가 하나도 안 돌면) — 묵은 pid 가 다른 레인 pid 와 겹쳐 안 뜨던 일(11-29 06:34Z)
pgrep -f "T1524_2026-11-28/lane.sh" >/dev/null || rm -f $O/lane-*.pid $O/janitor.pid
cd /home/user/t1524
nohup bash $H/janitor.sh > /dev/null 2>&1 &
nohup bash $H/lane.sh A "seg off 1020" > $O/lane-A.out 2>&1 < /dev/null &
nohup bash $H/lane.sh B "seg on 1020" > $O/lane-B.out 2>&1 < /dev/null &
nohup bash $H/lane.sh C "seg off 42" "seg on 42" > $O/lane-C.out 2>&1 < /dev/null &
sleep 2; echo "$(date -u +%FT%TZ) launch.sh head $(git -C /home/user/t1524 rev-parse --short HEAD) lanes: $(ls $O/lane-*.pid 2>/dev/null | tr '\n' ' ')" >> $O/meta.txt

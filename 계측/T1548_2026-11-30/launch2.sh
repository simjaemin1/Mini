#!/usr/bin/env bash
# T1548 조건 판 재기동 — 멱등. 판마다 레인 하나(러너가 4 개 미만일 때만 뜬다). 상자가 다시 뜨면: bash launch.sh && bash launch2.sh
O=/home/user/t1548-out; H=/home/user/Mini/계측/T1548_2026-11-30
mkdir -p $O/done $O/runs
pgrep -f "T1548_2026-11-30/lane2.sh" >/dev/null || rm -f $O/lane-[a-z]*.pid
cd /home/user/Mini
NB="ENABLE_BANDITS=0"
BR="T1438_DECAY=1 T1455_BRIDGE_DECAY=1 T1519_BRIDGE_SHARE=1 T537_SHORTCUT=1 T1438_DECAY_SET=lo T1548_BR_CLOCK=40 T1548_BR_BUILD=1 T1548_EXTRA_REQ=/home/user/Mini/계측/T1548_2026-11-30/t1548-bridge.js"
WF="WAR_FIXTURE=assault WAR_FIXTURE_DAY=40"
WF1="$WF T1548_FIX_ONCE=1"
L() { n=$1; shift; nohup bash $H/lane2.sh $n "$@" > $O/lane-$n.out 2>&1 < /dev/null & }
# 무조건 쌍(기준 — 센서스로 캐러밴 · 사냥꾼 짐을 본다) 저장 70
L k1 "uK 100 - 70 $NB"
L k2 "cK70 100 70 70 $NB"
# 전쟁 쌍 — 선전포고 40날(assault) · 저장 50 · 60 · 70 · 80
L w0 "uW 100 - 50,60,70,80 $NB $WF"
for c in 50 60 70 80; do L w$c "cW$c 100 $c $c $NB $WF"; done
# 다리 손질 쌍 — 저장 60
L b1 "uB2 100 - 60 $NB $BR"
L b2 "cB2 100 60 60 $NB $BR"
# 전쟁 쌍 2차 — 픽스처를 다시 뜬 프로세스에서 끈다(1차 cW50~80 은 픽스처가 다시 선포해 갈렸다) · 저장 40(선포 날 · 행군 몸) · 41(교전 중)
L v0 "uW2 80 - 40,41 $NB $WF1"
L v40 "cW40 80 40 40 $NB $WF1"
L v41 "cW41 80 41 41 $NB $WF1"
# 전쟁 쌍 3차 — 전쟁 저장 손잡이 켬(`T1517_WAR_SNAP=1` · 제품 기본 끔) · 같은 쌍 + 농성(siegehold · 선포 40 · 저장 44 — 여러 날 성을 에워싸는 갈래)
SN="T1517_WAR_SNAP=1"; SG="WAR_FIXTURE=siegehold WAR_FIXTURE_DAY=40 T1548_FIX_ONCE=1"
L s0 "uWS 80 - 40,41 $NB $WF1 $SN"
L s40 "cWS40 80 40 40 $NB $WF1 $SN"
L s41 "cWS41 80 41 41 $NB $WF1 $SN"
L g0 "uSG 80 - 44 $NB $SG"
L g1 "cSG44 80 44 44 $NB $SG"
L g2 "uSGS 80 - 44 $NB $SG $SN"
L g3 "cSGS44 80 44 44 $NB $SG $SN"
sleep 2; echo "$(date -u +%FT%TZ) launch2.sh head $(git -C /home/user/Mini rev-parse --short HEAD) lanes: $(ls $O/lane-[a-z]*.pid 2>/dev/null | tr '\n' ' ')" >> $O/meta.txt

#!/usr/bin/env bash
# (@regress 없음 — 러너 밖 · T1541 판 사슬 끝 — 사람 판 42 짝 · 끈 판 같음(마지막 꼴) · 흔들림 자(끔에 날 1 야생 굴림 하나 버림 — T1495 끔E 꼴) 셋)
#   ※ 쌍 사이 쉼 280 ms 판(P_OFFE_*)은 흔들림이 0 이었다 — 판 자 빠른 시계에선 데우기 · 다시 파기가 부팅 유예(30초 = 120날) 안이라 안 돈다 · 그래서 굴림 흔들림으로 다시
set -u
ROOT="$(cd "$(dirname "$0")/../../.." && pwd)"; cd "$ROOT" || exit 2
export RAW="${RAW:-/var/tmp/t1541w}"
R=scripts/t1541-run.sh
while [ ! -e "$RAW/done/P_OFF_7.done" ] || [ ! -e "$RAW/done/P_ON_7.done" ]; do sleep 20; done
bash $R P_OFF_42 pop off seed=42 & bash $R P_ON_42 pop on seed=42 & wait
bash $R SBC_OFF2 sbc off & bash $R P_OFFE2_1020 pop off seed=1020 T1541_EPS=1 & wait
bash $R P_OFFE2_7 pop off seed=7 T1541_EPS=1 & bash $R P_OFFE2_42 pop off seed=42 T1541_EPS=1 & wait
echo done > "$RAW/done/CHAIN5.done"

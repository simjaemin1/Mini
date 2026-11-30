#!/usr/bin/env bash
# (@regress 없음 — 러너 밖 · T1541 판 사슬 끝 — 흔들림 자 셋(끔에 날 1 곳간 한 단위 + 야생 굴림 하나 — T1495 끔E 꼴) · 끈 판 같음(마지막 꼴)은 따로 돈다)
#   ※ 쌍 사이 쉼 280 ms 판(P_OFFE_*) · 야생 굴림만 버린 판은 흔들림이 0 이었다 — 판 자 빠른 시계에선 데우기 · 다시 파기가 부팅 유예(30초 = 120날) 안이라 안 돌고, 몸 없는 판은 야생 굴림이 안 돈다
set -u
ROOT="$(cd "$(dirname "$0")/../../.." && pwd)"; cd "$ROOT" || exit 2
export RAW="${RAW:-/var/tmp/t1541w}"
R=scripts/t1541-run.sh
bash $R P_OFFE3_1020 pop off seed=1020 T1541_EPS=1
bash $R P_OFFE3_7 pop off seed=7 T1541_EPS=1 & bash $R P_OFFE3_42 pop off seed=42 T1541_EPS=1 & wait
echo done > "$RAW/done/CHAIN5.done"

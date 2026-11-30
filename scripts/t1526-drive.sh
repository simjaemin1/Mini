#!/usr/bin/env bash
# === scripts/t1526-drive.sh — T1526 판 줄을 둘씩 이어 돈다(끝 표시 있는 판은 건너뜀 · 줄 파일을 다시 읽으니 줄 끝에 판을 덧붙여도 된다) [계측 카드] ===
# (@regress 없음 — 러너 밖 · 판 도구 · `t1503-drive.sh` 를 본떠 새로 씀 · 있던 스크립트 손 0)
#   쓰는 법: setsid nohup bash -c 'bash scripts/t1526-drive.sh; echo EXIT $? > /var/tmp/t1526w/DRIVE.done' > /var/tmp/t1526w/drive.log 2>&1 < /dev/null &
#   줄 파일 $RAW/plan.txt — 한 줄 = `<tag> <arm> [k=v …]` (# 주석) · 먼저 끝난 자리에 다음 줄을 채운다(동시에 둘 · 4코어)
#   `$RAW/HOLD` 가 있으면 줄이 비어도 안 끝나고 기다린다.  `$RAW/SOLO` 가 있으면 한 번에 하나.  `$RAW/STOP` 이 있으면 새 판을 안 띄운다.
#   상자가 다시 떠도: 같은 줄로 다시 띄우면 끝 표시 있는 판은 건너뛰고 끝 표시 없는 판(도중에 죽은 판)은 처음부터 다시 돈다.
set -u
ROOT="$(cd "$(dirname "$0")/.." && pwd)"; cd "$ROOT" || exit 2
RAW="${RAW:-/var/tmp/t1526w}"; export RAW
next_line() { while IFS= read -r l; do case "$l" in ''|'#'*) continue;; esac; set -- $l; [ -e "$RAW/done/$1.done" ] && continue; [ -e "$RAW/running/$1" ] && continue; echo "$l"; return 0; done < "$RAW/plan.txt"; return 1; }
mkdir -p "$RAW/running"; rm -f "$RAW/running/"* 2>/dev/null
while :; do
  MAXJ="${MAXJ:-2}"; [ -e "$RAW/SOLO" ] && MAXJ=1
  while [ ! -e "$RAW/STOP" ] && [ "$(ls "$RAW/running" | wc -l)" -lt "$MAXJ" ]; do
    L="$(next_line)" || break
    set -- $L; tag="$1"; touch "$RAW/running/$tag"
    ( bash scripts/t1526-run.sh $L; rm -f "$RAW/running/$tag" ) &
    sleep 1
  done
  if [ "$(ls "$RAW/running" | wc -l)" -eq 0 ] && [ ! -e "$RAW/HOLD" ]; then { [ -e "$RAW/STOP" ] || ! next_line >/dev/null; } && break; fi
  sleep 15
done
echo DRIVE_DONE

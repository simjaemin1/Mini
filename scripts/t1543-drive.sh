#!/usr/bin/env bash
# === scripts/t1543-drive.sh — T1543 판 줄을 이어 돈다(끝 표시 있는 판은 건너뜀 · 줄 파일을 다시 읽는다) [계측 카드] ===
# (@regress 없음 — 러너 밖 · 판 도구 · `t1526-drive.sh` 를 본떠 새로 씀)
#   쓰는 법: setsid nohup bash -c 'bash scripts/t1543-drive.sh; echo EXIT $? > /var/tmp/t1543w/DRIVE.done' > /var/tmp/t1543w/drive.log 2>&1 < /dev/null &
#   줄 파일 $RAW/plan.txt — 한 줄 = `<tag> <arm> [k=v …]` (# 주석) · `src=<날>` 이 있으면 $RAW/save/d<날>/ck/READY 가 설 때까지 그 줄은 건너뛴다(다음 줄부터 돈다)
#   $RAW/STOP 이 있으면 새 판을 안 띄운다 · MAXJ(기본 2) 동시.  상자가 다시 떠도: 같은 줄로 다시 띄우면 끝 표시 있는 판은 건너뛰고 없는 판은 처음부터.
set -u
ROOT="$(cd "$(dirname "$0")/.." && pwd)"; cd "$ROOT" || exit 2
RAW="${RAW:-/var/tmp/t1543w}"; export RAW
next_line() {
  while IFS= read -r l; do
    case "$l" in ''|'#'*) continue;; esac
    set -- $l; [ -e "$RAW/done/$1.done" ] && continue; [ -e "$RAW/running/$1" ] && continue
    src=""; for kv in "$@"; do case "$kv" in src=*) src="${kv#src=}";; esac; done
    [ -n "$src" ] && [ ! -e "$RAW/save/d$src/ck/READY" ] && continue
    echo "$l"; return 0
  done < "$RAW/plan.txt"; return 1
}
pending() { while IFS= read -r l; do case "$l" in ''|'#'*) continue;; esac; set -- $l; [ -e "$RAW/done/$1.done" ] || return 0; done < "$RAW/plan.txt"; return 1; }
mkdir -p "$RAW/running"; rm -f "$RAW/running/"* 2>/dev/null
while :; do
  MAXJ="${MAXJ:-2}"
  while [ ! -e "$RAW/STOP" ] && [ "$(ls "$RAW/running" | wc -l)" -lt "$MAXJ" ]; do
    L="$(next_line)" || break
    set -- $L; tag="$1"; touch "$RAW/running/$tag"
    ( bash scripts/t1543-run.sh $L; rm -f "$RAW/running/$tag" ) &
    sleep 1
  done
  if [ "$(ls "$RAW/running" | wc -l)" -eq 0 ]; then { [ -e "$RAW/STOP" ] || ! pending; } && break; fi
  sleep 20
done
echo DRIVE_DONE

#!/usr/bin/env bash
# === scripts/t1627-run.sh — T1627 한 팔: t1611-run.sh(실제 시계 45날 · 시드 1020)를 팔 env 로 돌리고 끝나면 자식 CPU 합(bash times)을 적는다 [계측 카드 · 러너 밖 · 제품 무변] ===
# 쓰는 법: ARM=A|B|C RAW=/var/tmp/t1627/<arm> bash scripts/t1627-run.sh [날=45]   (A = 끔 · B = T698_BOUNDARY_SLICE=1 · C = T1503_CLOSE_SLICE=1 [T698 을 같이 켠다])
set -u
ROOT="$(cd "$(dirname "$0")/.." && pwd)"; cd "$ROOT" || exit 2
case "${ARM:?ARM=A|B|C}" in A) ;; B) export T698_BOUNDARY_SLICE=1;; C) export T1503_CLOSE_SLICE=1;; *) exit 2;; esac
export RAW VC=0 TMO="${TMO:-120m}"
bash scripts/t1611-run.sh 1020 "${1:-45}"
times > "$RAW/cpu.times.txt"

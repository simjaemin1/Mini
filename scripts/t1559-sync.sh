#!/usr/bin/env bash
# 끝 표시 · 하네스 출력 끝줄을 계측/ 로 복사해 커밋 · 푸시(진행 커밋). 쓰는 법: bash scripts/t1559-sync.sh "<한 줄>"
set -u; cd "$(dirname "$0")/.." || exit 2
W=/tmp/t1559; D=계측/T1559_2026-12-03; mkdir -p $D/done $D/tail
cp -n $W/done/* $D/done/ 2>/dev/null
for f in $W/log/*.log; do k=$(basename "$f" .log); tail -n 25 "$f" > "$D/tail/$k.txt"; done
git add -A "$D" 이어하기.md scripts/t1559-*.sh
git commit -qm "[승인 대기 · T1559] 진행 — ${1:-표시 복사}

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01LEwiRiheTWFAxpkKiTyC18"
for i in 1 2 3 4; do git push -q -u origin batch/red-nine-1203 2>&1 | grep -q . || break; sleep $((i*5)); done
git log --oneline -1

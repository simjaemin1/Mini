#!/bin/bash
# T2065 touched — 남은 161 가운데 welcome · 건물 묶음 · 접속 글자를 쥔 77 먼저(나머지 84 는 zone.js 를 싣기만 함)
cd /home/user/Mini-wb; D=계측/T2065_2026-12-11; G=$D/gates; P=$D/PROGRESS.md; export LIB_PORT_HOLD_MS=7200000 DISPLAY=:99
pgrep Xvfb >/dev/null || (Xvfb :99 -screen 0 1600x900x24 >/dev/null 2>&1 &)
echo "[trem2] 시작 $(date -u +%H:%M) · $(wc -l < $G/touched_pri_todo.txt)개" >> $P
bash scripts/run-regress.sh -j 2 $(cat $G/touched_pri_todo.txt) > $G/touched_pri.txt 2>&1; echo "exit $?" >> $G/touched_pri.txt
touch $D/trem2.done; echo "[trem2] 끝 $(date -u +%H:%M)" >> $P

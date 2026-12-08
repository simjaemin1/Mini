#!/bin/bash
# 끔 = 종전 바이트: 옛 코드(cdf3311b0 worktree) ↔ 새 코드 · 둘 다 손잡이 끔 · 시드 42 · 30날 · 끝나면 cmp_done
cd "$(dirname "$0")"; OLD=/tmp/claude-0/s/430354121474/scratchpad/old
job(){ echo "START $1 $(date -u +%FT%T)" >> cmp.log; ./job.sh "$2" 42 30 $1; echo "END $1 rc=$? $(date -u +%FT%T)" >> cmp.log; }
job CMP_OLD $OLD & job CMP_NEW /home/user/Mini & wait
touch cmp_done

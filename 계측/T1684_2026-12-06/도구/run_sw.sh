#!/bin/bash
# T1684 진단 두 판(읽기만 칸 T1684_SW=1): 끔 · 켬 510날 나란히 — 끔 날 504 목재 100 을 판 대상이 누구인지 · 켬에서 그 마을이 한 일 · 끝나면 sw_done
cd "$(dirname "$0")"
job(){ echo "START $1 $(date -u +%FT%T)" >> sw.log; ./job.sh $2 42 510 $1 T1684_SW=1; echo "END $1 rc=$? $(date -u +%FT%T)" >> sw.log; }
job SW_OFF_42 OFF & job SW_ON_42 ON & wait
touch sw_done

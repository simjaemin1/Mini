#!/bin/bash
# T1684 두 판 나란히: 시드 42 · 630날 · 끔(OFF_42) ↔ 켬(ON_42) · 끝나면 done
cd "$(dirname "$0")"
job(){ echo "START $1 $(date -u +%FT%T)" >> prog.log; ./job.sh $2 42 630 $1; echo "END $1 rc=$? $(date -u +%FT%T)" >> prog.log; }
job OFF_42 OFF & job ON_42 ON & wait
touch done

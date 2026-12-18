#!/bin/bash
# T1900 팔 셋: 시드 42 · 510날 · T1684_SW=1 · ㉮ T1545_JOB_SCALE=1 (A_JOB) ↔ ㉰ ㉮+ⓚ₂ (C_K2) 나란히 → 그다음 ⓞ 끔 (O_OFF) · 끝나면 arms_done
cd "$(dirname "$0")"
job(){ T=$1; shift; echo "START $T $(date -u +%FT%T)" >> arms.log; ./job.sh /home/user/Mini 42 510 $T T1684_SW=1 "$@"; echo "END $T rc=$? $(date -u +%FT%T)" >> arms.log; }
job A_JOB T1545_JOB_SCALE=1 & job C_K2 T1545_JOB_SCALE=1 T1769_K_FOOD_MARG=1 T1769_BIRTH_IN_K=1 T1783_K_FIELD_FULL=1 & wait
job O_OFF
touch arms_done

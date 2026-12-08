#!/bin/bash
# T1722 팔 둘 나란히: 시드 42 · 510날 · T1684_SW=1 · ㉮ T1545_JOB_SCALE=1 (A_JOB) ↔ ㉯ T1722_SITE_NEED=1 (B_SITE) · 끔 = T1684 SW_OFF_42 원자료 · 끝나면 arms_done
cd "$(dirname "$0")"
job(){ T=$1; shift; echo "START $T $(date -u +%FT%T)" >> arms.log; ./job.sh /home/user/Mini 42 510 $T T1684_SW=1 "$@"; echo "END $T rc=$? $(date -u +%FT%T)" >> arms.log; }
job A_JOB T1545_JOB_SCALE=1 & job B_SITE T1722_SITE_NEED=1 & wait
touch arms_done

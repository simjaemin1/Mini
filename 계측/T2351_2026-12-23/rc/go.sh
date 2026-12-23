#!/bin/bash
# go.sh <태그> <나무> <코어> <SHIFT> [덧 JSON] — 제 그물 이름공간에서 20분 한 판
rm -f /home/user/rc/$1.done; cd /home/user/rc
RUN_CAP_MIN=${CAP:-21} RUN_CLOSES=9 LOC_ENV="{\"E2E_NOW_SHIFT_MS\":\"$4\"${5:+,$5}}" unshare -n bash -c "python3 /home/user/rc/lo.py; exec taskset -c $3 node run.js $2 $1 /home/user/src/ck/w.db" > $1.out 2>&1
touch $1.done

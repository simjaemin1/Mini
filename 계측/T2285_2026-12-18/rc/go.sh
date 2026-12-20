#!/bin/bash
# go.sh <태그> <나무> [LOC_ENV 덧 JSON 조각] — 실제 시계 20분 판 하나 · T0 파일이 있으면 그 시각에 못 박음
TAG=$1; TREE=$2; X=$3; cd /home/user/t2285rc; rm -f $TAG.done
if [ -f T0 ]; then T0=$(cat T0); NOW=$(date +%s%3N); SH=$((T0-NOW)); LE="{\"E2E_NOW_SHIFT_MS\":\"$SH\"${X:+,$X}}"; else LE="{${X}}"; fi
echo "$(date) start $TAG $LE" >> chain.log
env RUN_CAP_MIN=20 RUN_CLOSES=4 RUN_AFTER2=200 LOC_ENV="$LE" node run.js $TREE $TAG /dev/shm/t85src/ck/w.db > $TAG.out 2>&1
echo "$(date) end $TAG rc $?" >> chain.log; touch $TAG.done

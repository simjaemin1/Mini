#!/bin/bash
# 감독: 판이 끝(progress.done)날 때까지 go.sh 를 다시 부른다(끊기면 마지막 체크포인트에서 이음 · 다섯 번까지)
arm=$1; seed=$2; D=/home/user/t2124/$arm-$seed
for i in 1 2 3 4 5; do
  /home/user/Mini/계측/T2124_2026-12-12/go.sh $arm $seed
  grep -q '"done": *true' $D/progress.json 2>/dev/null && break
  echo "sup retry $i $(date)" >> $D/sup.log; sleep 5
done
echo SUPDONE >> $D/sup.log

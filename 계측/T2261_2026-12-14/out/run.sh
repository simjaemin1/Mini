#!/bin/bash
# 손님 판 차례 — jobs.txt 한 줄 = 이름 env db day · jobs.pos = 끝낸 줄 수
cd /home/user/Mini
J=/home/user/t2261/g/jobs.txt; P=/home/user/t2261/g/jobs.pos
[ -f $P ] || echo 0 > $P
while true; do
  n=$(cat $P); line=$(sed -n "$((n+1))p" $J); [ -z "$line" ] && break
  read name envs db day <<< "$line"
  rm -rf /home/user/t2261/g/$name; mkdir -p /home/user/t2261/g/$name
  env $envs node 계측/T2234_2026-12-13/guest34.js --base $db --day $day --cap 60 --guests 임업1,어촌1,광산4 --outdir /home/user/t2261/g/$name > /home/user/t2261/g/$name/run.log 2>&1
  echo "$name rc=$? $(date +%H:%M)" >> /home/user/t2261/g/done.txt
  echo $((n+1)) > $P
done
echo ALL >> /home/user/t2261/g/done.txt

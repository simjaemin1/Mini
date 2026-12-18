#!/bin/bash
# [T2304] 한 판 — $1 이름 · $2 쪽 a(앞 = main 22531e5af)|b(뒤 = 가지) · $3 env · $4 db · $5 day : 제 그물 이름공간(unshare -n · lo 만)에서 기본 포트 3010/3020 (T2282 one2.sh 꼴)
name=$1; side=$2; envs=$3; db=$4; day=$5
tree=/home/user/t2304a; [ "$side" = b ] && tree=/home/user/Mini
out=/home/user/t2304w/g/$name-$side; rm -rf $out; mkdir -p $out
unshare -n bash -c "python3 /home/user/t2304w/loup.py && cd $tree && env $envs node 계측/T2304_2026-12-18/guest04.js --base $db --day $day --cap 60 --guests ${GUESTS:-임업1,어촌1,광산4} --tag $name-$side --outdir $out > $out/run.log 2>&1"
echo "$name-$side rc=$? $(TZ=Asia/Seoul date +%H:%M)" >> /home/user/t2304w/g/done.txt

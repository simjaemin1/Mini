#!/bin/bash
# T2278 일꾼 — 사용: worker.sh <포트 띠> · /tmp/t2278/jobs.txt 를 한 줄씩(flock) 가져가 run.sh 로
port=$1; O=/tmp/t2278; D=/home/user/Mini/계측/T2278_2026-12-18
while :; do
  job=$(flock $O/jobs.lock bash -c "n=\$(cat $O/jobs.pos 2>/dev/null || echo 0); l=\$(sed -n \"\$((n+1))p\" $O/jobs.txt); [ -n \"\$l\" ] && echo \$((n+1)) > $O/jobs.pos; echo \"\$l\"")
  [ -z "$job" ] && break
  echo "$(date -u +%T) 시작 $job" >> $O/worker-$port.log
  bash $D/run.sh $job $port
  echo "$(date -u +%T) 끝 $job" >> $O/worker-$port.log
done
echo done > $O/worker-$port.done

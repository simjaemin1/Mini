#!/bin/bash
# 판 여섯을 둘씩 차례로(400날 · 끊는 날 300 · 339 = T2279 판틀)
H=/home/user/Mini/계측/T2299_2026-12-18
for s in 7 42 1020; do
  bash $H/run99.sh off $s 400 & bash $H/run99.sh on $s 400 & wait
  for a in off on; do mkdir -p /dev/shm/t2299/keep/$a-$s; cp /dev/shm/t2299/$a-$s/{dep,obs}.*.json /dev/shm/t2299/$a-$s/*.json /dev/shm/t2299/keep/$a-$s/ 2>/dev/null; rm -rf /dev/shm/t2299/$a-$s/ck /dev/shm/t2299/$a-$s/w.db*; done
  mkdir -p /mnt/project-files/T2299/ && tar czf /mnt/project-files/T2299/keep-$s.tgz -C /dev/shm/t2299/keep off-$s on-$s
done
touch /dev/shm/t2299/q.done

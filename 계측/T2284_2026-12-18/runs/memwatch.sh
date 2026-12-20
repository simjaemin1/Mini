#!/bin/bash
# 남은 메모리 1.5 GB 밑이면 그림 판(shot284 · 크롬 · 그 존)을 먼저 죽인다
while true; do a=$(awk '/MemAvailable/{print int($2/1024)}' /proc/meminfo); echo "$(date +%H:%M:%S) $a" >> /home/user/t2284/mem.log
 if [ "$a" -lt 1500 ]; then pkill -9 -f shot284.js; pkill -9 -f chrom; for p in $(pgrep -f zone.js); do tr '\0' '\n' < /proc/$p/environ 2>/dev/null | grep -q "^DB_PATH=/dev/shm/t2284/shot-" && kill -9 $p; done; echo "kill shot" >> /home/user/t2284/mem.log; fi; sleep 10; done

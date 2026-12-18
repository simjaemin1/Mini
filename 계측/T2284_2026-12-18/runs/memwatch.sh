#!/bin/bash
# 남은 메모리 1.2 GB 밑이면 A 팔 존을 죽인다(정본 대조 N 을 살림) — t1308 은 다시 --resume
while true; do a=$(awk '/MemAvailable/{print int($2/1024)}' /proc/meminfo); echo "$(date +%H:%M:%S) $a" >> /home/user/t2284/mem.log
 if [ "$a" -lt 1200 ]; then for p in $(pgrep -f zone.js); do grep -qz "T577_OUT=/dev/shm/t2284/A\|/dev/shm/t2284/A" /proc/$p/environ 2>/dev/null && kill -9 $p && echo "kill A $p" >> /home/user/t2284/mem.log; done; fi; sleep 20; done

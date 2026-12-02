#!/usr/bin/env bash
# queue2.sh — 판 둘까지만(메모리 6.1GB) · 차례대로 · 한 줄 = job.sh 인자 / "TESTS" / "CMD <셸 줄>"
Q=/root/wt/r1544/queue.txt; L=/root/wt/r1544/queue.log
while :; do
  n=$(pgrep -fc "r1544/(job|tests|cmd)\.sh")
  if [ "$n" -lt 2 ]; then
    line=$(head -1 $Q); [ -z "$line" ] && break
    sed -i 1d $Q
    echo "$(date -u +%FT%TZ) 띄움: $line" >> $L
    case "$line" in
      TESTS) nohup bash /root/wt/r1544/tests.sh > /dev/null 2>&1 & ;;
      CMD\ *) nohup bash /root/wt/r1544/cmd.sh "${line#CMD }" > /dev/null 2>&1 & ;;
      *) nohup bash /root/wt/r1544/job.sh $line > /dev/null 2>&1 & ;;
    esac
    sleep 20
  fi
  sleep 30
done
echo "$(date -u +%FT%TZ) 줄 끝" >> $L

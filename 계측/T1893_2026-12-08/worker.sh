#!/bin/bash
Q=/root/t1893r/q.txt
while true; do
  J=$(flock /root/t1893r/q.lock bash -c "j=\$(head -1 $Q); [ -n \"\$j\" ] && sed -i 1d $Q; echo \"\$j\"")
  [ -z "$J" ] && exit 0
  /home/user/Mini/계측/T1893_2026-12-08/run.sh $J
done

#!/bin/bash
while true; do
  J=$(flock /root/t1884r/q.lock bash -c 'j=$(head -1 /root/t1884r/q.txt); [ -n "$j" ] && sed -i 1d /root/t1884r/q.txt; echo "$j"')
  [ -z "$J" ] && exit 0
  /root/t1884r/run.sh $J
done

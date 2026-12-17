#!/bin/bash
# usage: bg.sh <name> <args to t1609-corner.js>   (B1 표시 파일이 없어질 때까지 기다린 뒤 한 판 · 판이 안 서면(연결이 죽음 · 화면 안 건물 0) 한 번 더)
cd /tmp/wt-t1553; export LIB_PORT_HOLD_MS=7200000 DISPLAY=:99 WD_PORT=4455
n=$1; shift
out=""; prev=""; for a in "$@"; do [ "$prev" = "--out" ] && out=$a; prev=$a; done
for try in 1 2; do
  while [ -e /tmp/t1609-B1.running ]; do sleep 60; done
  node 계측/T1609_2026-12-04/t1609-corner.js "$@" > /tmp/t1609-res/$n.log 2>&1
  if [ -n "$out" ] && python3 /tmp/t1609-res/valid.py "$out"; then break; fi
  echo "RETRY $try" >> /tmp/t1609-res/$n.log
  [ -n "$out" ] && cp "$out" "$out.invalid$try" 2>/dev/null
done
echo DONE >> /tmp/t1609-res/$n.log

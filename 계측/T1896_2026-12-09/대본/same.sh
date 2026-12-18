#!/bin/bash
# T1896 같음 확인: 이번 판의 날 줄(t1662 win · cpu 뺌)과 T1699 원장(led · top)이 T1699 판과 같은가
S=${1:?scratch dir}; H99=/home/user/Mini/계측/T1699_2026-12-08
node $H99/대본/same.js $S/anone.t1662.win.jsonl $H99/판/anone.t1662.win.jsonl
cmp -s <(zcat $H99/판/anone.t1699.led.jsonl.gz) $S/anone.t1699.led.jsonl && echo "led 같음 $(wc -l < $S/anone.t1699.led.jsonl) 줄" || echo "led 다름"
cmp -s $H99/판/anone.t1699.top.jsonl $S/anone.t1699.top.jsonl && echo "top 같음 $(wc -l < $S/anone.t1699.top.jsonl) 줄" || echo "top 다름"

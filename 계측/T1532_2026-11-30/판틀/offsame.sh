#!/bin/bash
# 끈 판 같음 — 랩: lab-bnew ↔ lab-cfin(off · wab 1020 · 관찰기 판 다섯 md5) · 서버: new-1020-base ↔ new-1020-cbase(곡선 날 칸 — 옛 관찰기 칸 열두 + 덧붙인 칸 일곱 같은 칸만)
for arm in off wab; do
  echo "## 랩 800날 · 시드 1020 · $arm — 베이스 나무(b16b60d58 · T1532 없음) ↔ 이 가지($(git -C /root/t1532w/cnew rev-parse --short HEAD) · 손잡이 끔)"
  for f in t1407.json band.json probe.json world.json farm.json t1449.json; do
    a=$(md5sum /root/t1532runs/lab-bnew/lab-$arm-1020/$f 2>/dev/null | cut -c1-12); b=$(md5sum /root/t1532runs/lab-cfin/lab-$arm-1020/$f 2>/dev/null | cut -c1-12)
    echo "- $f $a · $b $([ -n "$a" ] && [ "$a" = "$b" ] && echo 같음 || echo 다름)"
  done
done

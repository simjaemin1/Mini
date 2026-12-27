#!/bin/bash
# T2417 — 다시 뜬 겨울 세계(날 319) 손님 판 둘을 나란히: 끔(T2103_VOC_MEMO=0) ↔ 켬(미설정 = 기본). 판틀은 T2415 run.sh(guest89 · 임업1) 그대로 · day-prof.cjs 만 얹음
# 쓰는 법: CAP=40 bash pair.sh <winter.db>   (첫 날 바뀜 = 뜬 뒤 약 700초 · 둘째 = 약 2,140초)
D=$(cd "$(dirname "$0")" && pwd); O=/home/user/t2417/pair; mkdir -p $O; rm -f $O/*.jsonl; export CAP=${CAP:-40}
export NODE_OPTIONS="-r $D/day-prof.cjs"   # 폴더 이름의 한글은 괜찮다(빈칸 없음)
T2103_VOC_MEMO=0 T2417_OUT=$O/off bash $D/../T2415_2026-12-27/run.sh t2417off $1 319 &
T2417_OUT=$O/on bash $D/../T2415_2026-12-27/run.sh t2417on $1 319 &
wait

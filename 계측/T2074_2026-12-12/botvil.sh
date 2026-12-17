#!/bin/bash
# botvil.sh <houses.json> <마을> <S> <날> — 그 마을 집마다 봇 한 밤(맨몸 마을 사람) → 아침 체력 줄
H=$1; V=$2; S=$3; D=$4; cd "$(dirname "$0")"
node -e "const r=require('./$H');const v=r.vils.find(v=>v.name==='$V');for(const h of r.houses.filter(h=>h.v===v.id))console.log([h.cx*32+16,h.cy*32+16,h.sh].join(','))" | while read hv; do
  T2070_WARM=0 T2074_HOUSE=$hv node t2074-bot.js night $S $D vil 2>/dev/null | grep '^{'
done

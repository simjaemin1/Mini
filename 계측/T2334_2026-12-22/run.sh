#!/bin/bash
# run.sh <field|live> <on|off> — T2334 ④ 몸 무제한 세계 끔 ↔ 켬. field = k1000(밭 세계 · 날 1,000 = 11월 26일 → 1,095 = 3월 1일) · live = 새 세계 0 → 60(3 ~ 4월 · 재민 로컬 꼴 T577_BODY=1)
# 코드 나무 = /home/user/t2334/tree(926ad4041 — 서버 무변)
set -e
K=$1; A=$2; T=/home/user/t2334/tree; W=/home/user/t2334; Q=/home/user/Mini/계측/T2334_2026-12-22
B=1; [ $A = off ] && B=0
export NODE_PATH=/home/user/Mini/node_modules
if [ $K = field ]; then
  R=$W/$A
  python3 - "$R" "$B" "$T" "$Q" <<'PY'
import json,sys
R,B,T,Q=sys.argv[1:5]; f=R+'/run/progress.json'; p=json.load(open(f)); e=p['env']
for k,v in list(e.items()): e[k]=v.replace('/home/user/t1810/b',R).replace('/home/user/Mini',T)
e['NODE_OPTIONS']+=' --require '+Q+'/obs34.cjs'; e['OBS34']=R+'/obs34.jsonl'; e['T2261_BERRY_SEASON']=B
p['dir']=R+'/run'; p['done']=False; p['tries']=0
json.dump(p,open(f,'w'),ensure_ascii=False,indent=1)
PY
  mkdir -p $R/obs; cd $T; node scripts/t1308-long-run.js --resume $R/run > $R/drv.log 2>&1 || true
else
  R=$W/live-$A; mkdir -p $R; cd $T
  export T577_BODY=1 VILLAGE_DAY_MS=1440000 VILLAGE_NPC_CAP=Infinity VILLAGE_CARAVAN_MAX=0 T745_VCLOCK=1 T2261_BERRY_SEASON=$B OBS34=$R/obs34.jsonl NODE_OPTIONS="--require $Q/obs34.cjs"
  node scripts/t1308-long-run.js ${3:-60} 1020 --cuts 30 --dir $R/run --tag live > $R/drv.log 2>&1 || true
fi
echo done > $R/done

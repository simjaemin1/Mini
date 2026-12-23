#!/bin/bash
# run.sh <field|live|fall|winter> <on|off> — T2342 ④(T2334 판틀 · 관찰기만 obs42) 몸 무제한 세계 끔 ↔ 켬. field = k1000(밭 세계 · 날 1,000 = 11월 26일 → 1,095 = 3월 1일) · live = 새 세계 0 → 60(3 ~ 4월 · 재민 로컬 꼴 T577_BODY=1) · fall = 정본 꼴로 구운 날 240(10월 27일) 세계 base 에서 몸 무제한으로 갈아 240 → 300(12월 25일)
# 코드 나무 = /home/user/t2334/tree(56301a637)
set -e
K=$1; A=$2; T=/home/user/t2342/tree; W=/home/user/t2342; Q=/home/user/Mini/계측/T2342_2026-12-23
B=1; [ $A = off ] && B=0
export NODE_PATH=/home/user/Mini/node_modules
if [ $K = field ]; then
  R=$W/$A
  python3 - "$R" "$B" "$T" "$Q" <<'PY'
import json,sys
R,B,T,Q=sys.argv[1:5]; f=R+'/run/progress.json'; p=json.load(open(f)); e=p['env']
for k,v in list(e.items()): e[k]=v.replace('/home/user/t1810/b',R).replace('/home/user/Mini',T)
e['NODE_OPTIONS']+=' --require '+Q+'/obs42.cjs'; e['OBS34']=R+'/obs34.jsonl'; e['T2261_BERRY_SEASON']=B
p['dir']=R+'/run'; p['done']=False; p['tries']=0
json.dump(p,open(f,'w'),ensure_ascii=False,indent=1)
PY
  mkdir -p $R/obs; cd $T; node scripts/t1308-long-run.js --resume $R/run > $R/drv.log 2>&1 || true
elif [ $K = fall ] || [ $K = winter ]; then
  # winter = 같은 base 를 정본 꼴로 날 290(12월 16일)까지 더 구운 것(progress cuts 240,290)에서 290 → 320
  # base = (cd $T; T745_VCLOCK=1 node scripts/t1308-long-run.js 300 1020 --cuts 240 --dir $W/base/run --tag base) — 날 240 체크포인트가 서면 멈춤
  R=$W/$K-$A; mkdir -p $R/run; cp -r $W/base/run/ck $R/run/; cp $W/base/run/progress.json $R/run/
  python3 - "$R" "$B" "$Q" "${3:-300}" <<'PY'
import json,sys
R,B,Q,D=sys.argv[1:5]; f=R+'/run/progress.json'; p=json.load(open(f)); e=p['env']
e.update(T577_BODY='1',VILLAGE_DAY_MS='1440000',VILLAGE_NPC_CAP='Infinity',T1517_WAR_SNAP='0',T2261_BERRY_SEASON=B,OBS34=R+'/obs34.jsonl',NODE_OPTIONS='--require '+Q+'/obs42.cjs')
p.update(dir=R+'/run',done=False,tries=0,days=int(D),cuts=[p['ck'],int(D)-1])
json.dump(p,open(f,'w'),ensure_ascii=False,indent=1)
PY
  cd $T; OBS34=$R/obs34.jsonl NODE_OPTIONS="--require $Q/obs42.cjs" node scripts/t1308-long-run.js --resume $R/run > $R/drv.log 2>&1 || true
else
  R=$W/live-$A; mkdir -p $R; cd $T
  export T577_BODY=1 VILLAGE_DAY_MS=1440000 VILLAGE_NPC_CAP=Infinity VILLAGE_CARAVAN_MAX=0 T745_VCLOCK=1 T2261_BERRY_SEASON=$B OBS34=$R/obs34.jsonl NODE_OPTIONS="--require $Q/obs42.cjs"
  node scripts/t1308-long-run.js ${3:-60} 1020 --cuts 30 --dir $R/run --tag live > $R/drv.log 2>&1 || true
fi
echo done > $R/done

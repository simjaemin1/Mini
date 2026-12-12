#!/bin/bash
# karm.sh <off|on> — T2085 덧: k1000(날 1,000) → 날 1,100 한 마디(디스크가 마디 체크포인트 복사를 못 받음) · T2048 arm.sh 판틀(T1867 ⓒ₁ env) 그대로 + T2085 관찰기
#   off = T1518_FUEL_COLD=0 · 나머지 넷 미설정 / on = 묶음 다섯(T1518_FUEL_COLD=1 T1958_COLD_HOUSE=1.0 T1958_COLD_SHELTER=0 T2078_NPC_CLOTH_WARM=1 T2045_COLD_OVER=1)
#   ★k1000 세계는 0 ~ 1,000날을 T1518_FUEL_COLD=1 로 자랐다(c1 env) — off 팔은 날 1,000 에서 그 손잡이를 끈 것.
set -e
a=$1; R=/home/user/t2085/k$a
mkdir -p $R && cd $R && [ -d run ] || tar xzf /mnt/project-files/worlds/T1776/k1000.tgz
python3 - "$R" "$a" <<'PY'
import json,sys
R,a=sys.argv[1:3]
p=json.load(open(R+'/run/progress.json')); c=json.load(open('/home/user/t1867/c1/run/progress.json'))
env=dict(c['env']); old='/home/user/t1867/c1'
for k,v in list(env.items()):
  if isinstance(v,str) and old in v: env[k]=v.replace(old,R)
env['NODE_OPTIONS']=env['NODE_OPTIONS']+' --require /home/user/Mini/계측/T2085_2026-12-12/t2085-obs.cjs'
env['T2082_OUT']=R+'/obs/t2085'; env['T2005_RADIUS_GROW']='0'
for k in ('T1518_FUEL_COLD','T1958_COLD_HOUSE','T1958_COLD_SHELTER','T2078_NPC_CLOTH_WARM','T2045_COLD_OVER'): env.pop(k,None)
if a=='on': env.update(T1518_FUEL_COLD='1',T1958_COLD_HOUSE='1.0',T1958_COLD_SHELTER='0',T2078_NPC_CLOTH_WARM='1',T2045_COLD_OVER='1')
else: env['T1518_FUEL_COLD']='0'
p['env']=env; p['dir']=R+'/run'; p['days']=1100; p['cuts']=[1000]; p['done']=False; p['tries']=0
json.dump(p,open(R+'/run/progress.json','w'),ensure_ascii=False,indent=1)
PY
mkdir -p $R/obs; cd /home/user/Mini
( while [ ! -s $R/run/w.db ] || [ $(stat -c %s $R/run/w.db) -lt 500000000 ]; do sleep 5; done; sleep 60; rm -f $R/run/ck/w.db $R/run/ck/w.db-wal $R/run/ck/w.db-shm; echo "ck db 지움 $(date)" >> $R/drv.log ) &
s=$(date +%s); NODE_PATH=/home/user/Mini/node_modules node scripts/t1308-long-run.js --resume $R/run >> $R/drv.log 2>&1 || true
echo "EXIT $(( $(date +%s)-s ))s" >> $R/drv.log

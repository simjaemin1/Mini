#!/bin/bash
# T2048 arm.sh (T2005 · T2012 판틀 /tmp/t1954/t2005arm.sh 그대로 + T2048 관찰기 · T2045_COLD_OVER · T2048_FAKE)
# arm.sh <팔 이름> <HOUSE 또는 -> <SHELTER 또는 -> — k1000 → 날 1,096(T1867 ⓒ₁ 판틀 그대로 + T1958 손잡이 + 밤 관찰기) · 한 팔
set -e
a=$1; H=$2; S=$3; R=${T2048_ROOT:-/home/user/t2048}/$a
mkdir -p $R && cd $R && [ -d run ] || tar xzf /mnt/project-files/worlds/T1776/k1000.tgz
python3 - "$R" "$H" "$S" "$a" <<'PY'
import json,sys,os
R,H,S,a=sys.argv[1:5]
p=json.load(open(R+'/run/progress.json')); c=json.load(open('/home/user/t1867/c1/run/progress.json'))
env=dict(c['env']); old='/home/user/t1867/c1'
for k,v in list(env.items()):
  if isinstance(v,str) and old in v: env[k]=v.replace(old,R)
env['NODE_OPTIONS']=env['NODE_OPTIONS']+' --require /home/user/Mini/계측/T1991_2026-12-09/t1991-night.cjs --require /home/user/Mini/계측/T2048_2026-12-11/t2048-obs.cjs'
env['T2048_OBS']=R+'/obs'; env['T2048_ARM']=a
if os.environ.get('T2070_PRE'): env['NODE_OPTIONS']=env['NODE_OPTIONS']+' --require '+os.environ['T2070_PRE']
for k in ('T2045_COLD_OVER','T2048_FAKE','T2002_ROOF_ANYWHERE','T1987_ROUT_HOME','T1989_WALL_STAY','T745_VCLOCK','T2070_DARK_VIL','T2074_OUT','T2074_DSHIFT','VILLAGE_DAY_MS','T1517_WAR_SNAP','T2078_NPC_CLOTH_WARM'):
  env.pop(k,None)
  if os.environ.get(k): env[k]=os.environ[k]
env['T1991_NOBS']=R+'/obs'; env['T2005_RADIUS_GROW']=os.environ.get('T2005','0'); env['T1991_ARM']=a; env['T1991_RUNM']=(H if H!='-' else '0.30')
for k in ('T1958_COLD_HOUSE','T1958_COLD_SHELTER'): env.pop(k,None)
if H!='-': env['T1958_COLD_HOUSE']=H
if S!='-': env['T1958_COLD_SHELTER']=S
import os
if os.environ.get('REV')=='1':
  for k in 'T1842_CRAFT_WEAR T1805_MUSTER_REACH T1424_DEER_SHEET T1631_FOX_SHEET T1631_TIGER_SHEET T1419_FOOD_NEED T1929_FAMINE_MF T1467_STILL T1942_SNAP_LEAN T1903_SNAP_CHEAP'.split(): env[k]='0'
p['env']=env; p['dir']=R+'/run'; p['days']=int(os.environ.get('DAYS','1096')); p['cuts']=[x for x in c['cuts'] if x < p['days'] and (os.environ.get('NOCUT')!='1' or x<=1000)]; p['done']=False; p['tries']=0   # NOCUT=1: 날 1000 뒤 마디 없음(날 1050 체크포인트 복사 = 디스크 600 MB 가 없음)
json.dump(p,open(R+'/run/progress.json','w'),ensure_ascii=False,indent=1)
PY
mkdir -p $R/obs; cd /home/user/Mini
s=$(date +%s); NODE_PATH=/home/user/Mini/node_modules node scripts/t1308-long-run.js --resume $R/run > $R/drv.log 2>&1 || true
echo "EXIT $(( $(date +%s)-s ))s" >> $R/drv.log

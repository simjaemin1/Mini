#!/bin/bash
# 팔 하나: live-d70(ck 70) → 72 · 관찰기(틱 시계 맨 앞 + T1879) · 덧 env KEY=VAL … · 쓰기: bash arm.sh <이름> [KEY=VAL …]
NAME=$1; shift; R=/home/user/t1933; D=$R/$NAME
rm -rf $D; mkdir -p $D && tar -C $D -xzf /home/user/t1879/live-d70.tgz
python3 - "$D" "$R/$NAME" "$@" <<'P'
import json,sys
d,base=sys.argv[1:3]; p=json.load(open(d+'/progress.json'))
p['dir']=d; p['days']=72; p.pop('cuts',None); p['every']=2; p['done']=False; p['tries']=0
e=p['env']; e['T1879_OUT']=base+'.t1879.jsonl'; e['T1933_OUT']=base+'.tick.jsonl'
e['NODE_OPTIONS']='--require /home/user/t1933/tools/t1933-tick.cjs --require /home/user/t1908/tools/t1879-obs.cjs'
for kv in sys.argv[3:]: k,v=kv.split('=',1); e[k]=v
json.dump(p,open(d+'/progress.json','w'),ensure_ascii=False,indent=1); print(e)
P
cd /home/user/wt && node scripts/t1308-long-run.js --resume $D > $R/$NAME.runner.log 2>&1
echo "RC=$?" >> $R/$NAME.runner.log

#!/bin/bash
# T1902 판: 뜬 세계 tgz 에서 <끝 날> 까지 — 관찰기 둘(T1902 세는 훅 맨 앞 + T1879 마을 칸) · 덧 env 는 KEY=VAL 로
# 쓰기: bash 계측/T1902_2026-12-08/run.sh <이름> <tgz> <끝 날> [KEY=VAL …]
NAME=$1; TGZ=$2; END=$3; shift 3; R=/home/user/t1902; D=$R/$NAME
rm -rf $D; mkdir -p $D && tar -C $D -xzf $TGZ
H=/home/user/wt/계측/T1902_2026-12-08/t1902-hook.cjs; O=/home/user/wt/계측/T1879_2026-12-08/t1879-obs.cjs
python3 - "$D" "$END" "$R/$NAME" "$H" "$O" "$@" <<'P'
import json,sys
d,end,base,h,o=sys.argv[1:6]; p=json.load(open(d+'/progress.json'))
p['dir']=d; p['days']=int(end); p.pop('cuts',None); p['every']=int(end)-p['ck']; p['done']=False; p['tries']=0
e=p['env']; e['T1879_OUT']=base+'.t1879.jsonl'; e['T1902_OUT']=base+'.t1902.jsonl'
e['NODE_OPTIONS']='--require '+h+' --require '+o
for kv in sys.argv[6:]: k,v=kv.split('=',1); e[k]=v
json.dump(p,open(d+'/progress.json','w'),ensure_ascii=False,indent=1)
print(json.dumps(p['env'],ensure_ascii=False))
P
cd /home/user/wt && node scripts/t1308-long-run.js --resume $D > $R/$NAME.runner.log 2>&1
echo "RC=$?" >> $R/$NAME.runner.log

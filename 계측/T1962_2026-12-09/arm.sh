#!/bin/bash
# 팔 하나: live-d70b(ck 71) → DAYS(기본 73) · 관찰기(T1951 맨 앞 + T1962 원석 줄 + t650 + T1879) · 쓰기: DAYS=73 bash arm.sh <이름> [KEY=VAL …]
NAME=$1; shift; R=/home/user/t1962; D=$R/$NAME; DAYS=${DAYS:-73}; W=${W:-/home/user/w62}
rm -rf $D; mkdir -p $D && cp -r $R/src/ck $D/ck && cp $R/src/progress.json $D/
python3 -I - "$D" "$R/$NAME" "$DAYS" "$W" "$@" <<'P'
import json,sys
d,base,days,w=sys.argv[1:5]; p=json.load(open(d+'/progress.json'))
p['dir']=d; p['days']=int(days); p.pop('cuts',None); p['every']=10; p['done']=False; p['tries']=0; p['segs']=[]
e=p['env']; e['T1879_OUT']=base+'.t1879.jsonl'; e['T1951_OUT']=base+'.obs.jsonl'; e['T1962_OUT']=base+'.ore.jsonl'
e['NODE_OPTIONS']='--require /home/user/t1962/tools/t1951-obs.cjs --require /home/user/t1962/tools/t1962-ore.cjs --require '+w+'/scripts/t650-print.js --require /home/user/t1908/tools/t1879-obs.cjs'
for kv in sys.argv[5:]: k,v=kv.split('=',1); e[k]=v
json.dump(p,open(d+'/progress.json','w'),ensure_ascii=False,indent=1); print(e)
P
rm -f $R/$NAME.obs.jsonl* $R/$NAME.t1879.jsonl $R/$NAME.ore.jsonl
cd $W && node scripts/t1308-long-run.js --resume $D > $R/$NAME.runner.log 2>&1
echo "RC=$?" >> $R/$NAME.runner.log

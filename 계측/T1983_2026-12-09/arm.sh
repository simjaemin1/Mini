#!/bin/bash
# 팔 하나: SRC(ck 가 든 폴더 · progress.json) → DAYS · 관찰기 T1951(틱 · 원자 저장 시계) + T1970(묶음 꺼내기 · 넣기) + t650 + T1879
# 쓰기: SRC=/home/user/t1981/src100 DAYS=102 bash arm.sh <이름> [KEY=VAL …]
NAME=$1; shift; R=/home/user/t1983; D=$R/$NAME; W=${W:-/home/user/wt}; SRC=${SRC:-/home/user/t1962/src}
rm -rf $D; mkdir -p $D && cp -r $SRC/ck $D/ck && cp $SRC/progress.json $D/
python3 -I - "$D" "$R/$NAME" "$DAYS" "$W" "$@" <<'P'
import json,sys
d,base,days,w=sys.argv[1:5]; p=json.load(open(d+'/progress.json'))
p['dir']=d; p['days']=int(days); p['cuts']=[int(x) for x in __import__('os').environ.get('CUTS','').split(',') if x]; p['every']=10; p['done']=False; p['tries']=0; p['segs']=[]
e=p['env']; e['T1879_OUT']=base+'.t1879.jsonl'; e['T1951_OUT']=base+'.obs.jsonl'; e['T1970_OUT']=base+'.bind.jsonl'; e['T1983_OUT']=base+'.t1983.jsonl'; e['T1983_CHOKE']='/home/user/t1981/k1.t1981.jsonl.choke.json'; e.update({'T1440_ROAD_RULE':'1','T1466_ROAD_FAST':'1','T1492_ROAD_SLICE':'1','T1470_ROAD_PIN':'1','T1447_PERSON_GRUDGE':'1','T1520_PUNISH_FLOW':'1'}); e['T1951_LINE']='21401'
e['NODE_OPTIONS']='--require /home/user/t1962/tools/t1951-obs.cjs --require /home/user/t1981/tools/t1970-bind.cjs --require /home/user/t1983/tools/t1983-obs.cjs --require '+w+'/scripts/t650-print.js --require /home/user/t1908/tools/t1879-obs.cjs'
for kv in sys.argv[5:]: k,v=kv.split('=',1); e[k]=v
json.dump(p,open(d+'/progress.json','w'),ensure_ascii=False,indent=1); print(e)
P
rm -f $R/$NAME.obs.jsonl* $R/$NAME.t1879.jsonl $R/$NAME.bind.jsonl $R/$NAME.t1983.jsonl*
cd $W && node scripts/t1308-long-run.js --resume $D > $R/$NAME.runner.log 2>&1
echo "RC=$?" >> $R/$NAME.runner.log

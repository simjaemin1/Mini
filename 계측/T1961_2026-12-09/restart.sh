#!/bin/bash
# restart.sh <트리> <끊긴 이름> <새 이름> — 끊긴 일터 DB 를 체크포인트로 · 마지막 돌고 있는 원자 저장 순간에서 → 90
W=$1; K=$2; NEW=$3; S=/home/user/t1961/$K; D=/home/user/t1961/$NEW; rm -rf $D; mkdir -p $D/ck
for f in w.db w.db-wal w.db-shm state.json; do [ -f $S/$f ] && cp $S/$f $D/ck/$f; done
python3 -I - "$S" "$D" "/home/user/t1961/$NEW" "/home/user/t1961/$K.obs.jsonl.last.json" <<'P'
import json,sys
s,d,base,lastf=sys.argv[1:5]; L=json.load(open(lastf)); p=json.load(open(s+'/progress.json'))
day=62
json.dump({'tag':'stop','at':L['V'],'day':L['day']},open(d+'/ck/stop-%d.json'%day,'w'))
json.dump({'why':'t1951-save','V':L['V'],'phase':L['phase']},open(d+'/ck/phase-%d.json'%day,'w'))
open(d+'/ck/day','w').write(str(day))
p['dir']=d; p['ck']=day; p['segs']=[]; p['done']=False; p['tries']=0; p['tag']=p['tag']+'r'
e=p['env']; e.pop('T1951_KILL',None); e['T1951_OUT']=base+'.obs.jsonl'
json.dump(p,open(d+'/progress.json','w'),ensure_ascii=False,indent=1); print('from V',L['V'],'day',L['day'],p.get('cuts'),p.get('every'))
P
cd $W && node scripts/t1308-long-run.js --resume $D > /home/user/t1961/$NEW.out 2>&1; echo "rc=$?" >> /home/user/t1961/$NEW.out

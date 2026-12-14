#!/bin/bash
# 끊긴 판(KILLED · T1951_KILL 로 SIGKILL) 의 일터 DB 를 그대로 체크포인트로 — 마지막 돌고 있는 원자 저장 순간(V · 간격 위상)에서 같은 팔로 다시 뜸 → DAYS
# 쓰기: DAYS=74 bash restart.sh <끊긴 이름> <새 이름>
K=$1; NEW=$2; R=/home/user/t1981; W=${W:-/home/user/wt}; S=$R/$K; D=$R/$NEW; DAYS=${DAYS:-73}
rm -rf $D; mkdir -p $D/ck
for f in w.db w.db-wal w.db-shm state.json; do [ -f $S/$f ] && cp $S/$f $D/ck/$f; done
python3 -I - "$S" "$D" "$R/$NEW" "$DAYS" "$R/$K.obs.jsonl.last.json" <<'P'
import json,sys
s,d,base,days,lastf=sys.argv[1:6]; L=json.load(open(lastf)); p=json.load(open(s+'/progress.json'))
day=72
json.dump({'tag':'stop','at':L['V'],'day':L['day'],'t1951':'last running atomic save'},open(d+'/ck/stop-%d.json'%day,'w'))
json.dump({'why':'t1951-save','V':L['V'],'phase':L['phase']},open(d+'/ck/phase-%d.json'%day,'w'))
open(d+'/ck/day','w').write(str(day))
p['dir']=d; p['days']=int(days); p['ck']=day; p['segs']=[]; p['done']=False; p['tries']=0; p['every']=10
e=p['env']; e.pop('T1951_KILL',None); e.pop('T1981_BUILD',None); e['T1981_CHOKE']=s.rstrip('/')+'.t1981.jsonl.choke.json'; e['T1879_OUT']=base+'.t1879.jsonl'; e['T1951_OUT']=base+'.obs.jsonl'; e['T1970_OUT']=base+'.bind.jsonl'; e['T1981_OUT']=base+'.t1981.jsonl'
json.dump(p,open(d+'/progress.json','w'),ensure_ascii=False,indent=1); print('restart from V',L['V'],'save day',L['day'],e)
P
rm -f $R/$NEW.obs.jsonl* $R/$NEW.t1879.jsonl $R/$NEW.bind.jsonl $R/$NEW.t1981.jsonl*
cd $W && node scripts/t1308-long-run.js --resume $D > $R/$NEW.runner.log 2>&1
echo "RC=$?" >> $R/$NEW.runner.log

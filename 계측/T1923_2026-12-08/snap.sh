#!/bin/bash
# 본 판 ck 가 80 · 90 · 100 이 되면 /mnt/project-files/worlds/T1879/live-d<날>b.tgz 로(이미 있으면 건너뜀) — 끝 표시 run.runner.log RC=
D=/home/user/t1923/run; W=/mnt/project-files/worlds/T1879
while true; do
  ck=$(python3 -c "import json;print(json.load(open('$D/progress.json'))['ck'])" 2>/dev/null)
  for d in 80 90 100; do
    f=$W/live-d${d}b.tgz
    if [ "$ck" = "$d" ] && [ ! -s "$f" ]; then
      python3 - "$D" "$d" <<'P'
import json,sys
d,day=sys.argv[1],int(sys.argv[2]); p=json.load(open(d+'/progress.json'))
p['dir']='/home/user/t1879/long'; p['days']=600; p['cuts']=list(range(day+10,600,10)); p['done']=False; p['tries']=0
p['env']={'T577_BODY':'1','T1879_OUT':'/home/user/t1879/long.jsonl','NODE_OPTIONS':'--require /home/user/wt/계측/T1879_2026-12-08/t1879-obs.cjs'}
json.dump(p,open('/home/user/t1923/pk-progress.json','w'),ensure_ascii=False,indent=1)
P
      mkdir -p /home/user/t1923/pk$d && cp /home/user/t1923/pk-progress.json /home/user/t1923/pk$d/progress.json
      tar -C $D -czf /home/user/t1923/live-d${d}b.tgz ck -C /home/user/t1923/pk$d progress.json && cp /home/user/t1923/live-d${d}b.tgz $f && echo "$(date -u +%T) 올림 $f $(stat -c %s $f)" >> /home/user/t1923/snap.log
    fi
  done
  grep -q "^RC=" /home/user/t1923/run.runner.log && [ "$(grep -c '^RC=' /home/user/t1923/run.runner.log)" -ge 2 ] && break
  sleep 30
done

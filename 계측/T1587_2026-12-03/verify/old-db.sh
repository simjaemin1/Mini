#!/usr/bin/env bash
# C — 옛 코드가 쓴 체크포인트(cD40/ck · 표 onboarding_arrival 없음)를 지금 코드로 이어 받아 40→46날.
O=/tmp/t1587-v; D=$O/runs/cOld; SRC=/tmp/t1572-out/runs/cD40
while [ ! -f $O/q.done ]; do sleep 5; done
rm -rf $D; mkdir -p $D/obs $D/tmp; cp -r $SRC/ck $D/ck
python3 - <<PY
import json
p=json.load(open('$SRC/progress.json'))
p.update(tag='cOld',dir='$D',days=46,ck=40,done=False,cuts=[40],segs=[p['segs'][0]])
p.pop('ended',None)
e=p['env']; e['T1572_LOG']='$D/midcut.jsonl'; e['T1548_OBS']='$D/obs'; e['T1548_TAG']='cOld'; e['LONG_RUN_HEAP_MB']='3072'; e['TMPDIR']='$D/tmp'
json.dump(p,open('$D/progress.json','w'),indent=1)
PY
cd /home/claude/durango-mini
TMPDIR=$D/tmp LONG_RUN_HEAP_MB=3072 node scripts/t1308-long-run.js --resume $D > $D/runner.out 2>&1
echo "rc=$?" >> $D/runner.out
echo done > $O/c.done

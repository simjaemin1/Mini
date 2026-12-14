#!/usr/bin/env bash
# (러너 밖 · T2092) 한 팔: live-d100b 를 새 폴더에 풀고 여덟 시간 꺼져 있던 것으로 다시 띄워 econ 이틀(STOP 날까지) 돌린다.
#   쓰는 법: run-arm.sh <A|B|B0> <폴더> <멈출 econ 날>   — A 지금 규칙 · B epoch + 앵커를 함께 밂 · B0 epoch 만 밂(앵커 그대로)
set -euo pipefail
ARM=$1; D=$2; STOP=$3; SHIFT=28800000; R=$(cd "$(dirname "$0")/../.." && pwd)
rm -rf "$D"; mkdir -p "$D"; tar -C "$D" -xzf /mnt/project-files/worlds/T1879/live-d100b.tgz
python3 -I - "$D" "$STOP" "$ARM" "$SHIFT" "$R" <<'P'
import json,sys,sqlite3
D,STOP,ARM,SHIFT,R=sys.argv[1],int(sys.argv[2]),sys.argv[3],int(sys.argv[4]),sys.argv[5]
p=json.load(open(D+'/progress.json')); p['dir']=D; p['cuts']=[]; p['days']=STOP; p['segs']=p['segs'][-1:]   # 마지막 마디 = STOP 날에서 끝(다음 마디를 안 띄움)
p['env']={'T577_BODY':'1','T2092_OUT':D+'/obs.jsonl','NODE_OPTIONS':'--require '+R+'/계측/T2092_2026-12-12/obs.cjs'}
json.dump(p,open(D+'/progress.json','w'),ensure_ascii=False)
if ARM=='B':
    d=sqlite3.connect(D+'/ck/w.db'); M=json.loads(d.execute("select data from world_meta where zone='hanbando'").fetchone()[0])
    M['anchor']['epoch']=M['anchor'].get('epoch',0)+SHIFT; M['anchor']['at']=M['anchor']['at']+SHIFT
    d.execute("update world_meta set data=? where zone='hanbando'",(json.dumps(M),)); d.commit(); d.close()
    print('anchor', M['anchor']['epoch'], M['anchor']['at'])
P
cd "$R"
T2092_SHIFT_MS=$SHIFT T2092_ARM=${ARM:0:1} node -r "$R/계측/T2092_2026-12-12/wrap.cjs" scripts/t1308-long-run.js --resume "$D"

#!/bin/bash
# 마디마다 ck — 상자 재시작이면 같은 스크립트를 다시 띄우면 남은 팔부터(done 이면 건너뜀)
for D in KW KR; do
  if python3 -c "import json,sys;sys.exit(0 if json.load(open('/home/user/t1936/$D/run/progress.json'))['done'] else 1)"; then continue; fi
  CAP=7000 /tmp/t1936/chain_$D.sh
done

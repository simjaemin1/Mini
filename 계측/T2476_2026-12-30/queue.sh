#!/bin/bash
# T2476 — 네 철을 하나씩 이어 돌리고(이미 끝난 판은 건너뜀) 끝난 판은 바로 프로젝트 폴더로 옮긴다
D=$(cd "$(dirname "$0")" && pwd); W=/home/user/w; L=/home/user/t2476; S=/mnt/project-files/T2476
while read -r n b d; do [ -f "$S/run-$n/run.json" ] && continue; CAP=60 bash "$D/run.sh" $n $b $d < /dev/null
  mkdir -p "$S/run-$n"; for f in $L/run-$n/*; do case $f in *.db|*.log) gzip -c "$f" > "$S/run-$n/$(basename "$f").gz";; *) cp "$f" "$S/run-$n/";; esac; done
done <<< "spring none 0
autumn $W/autumn-cap.db 240
winter $W/winter-cap.db 319
summer $W/summer_r-cap.db 100"
touch $L/ALLDONE

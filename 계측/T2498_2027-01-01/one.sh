#!/bin/bash
# T2498 — bash one.sh <이름> <세계 db | none> <날> : 한 판 돌리고(run.sh) 끝나면 바로 프로젝트 폴더로 옮긴다. 이미 끝난 판은 건너뜀. 판은 하나씩만
D=$(cd "$(dirname "$0")" && pwd); L=/home/user/t2498/run-$1; S=/mnt/project-files/T2498/run-$1; [ -f "$S/run.json" ] && exit 0
CAP=${CAP:-60} bash "$D/run.sh" "$@" < /dev/null
mkdir -p "$S"; for f in "$L"/*; do case $f in *.db|*.log) gzip -c "$f" > "$S/$(basename "$f").gz";; *) cp "$f" "$S/";; esac; done; cat "$L/done"

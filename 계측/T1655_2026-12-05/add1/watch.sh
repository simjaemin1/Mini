#!/usr/bin/env bash
# canon 판이 100날마다 덮어쓰는 관찰기 저장본을 날 번호로 복사해 둔다
cd /home/user/Mini/계측/T1655_2026-12-05/add1/runs; last=0
while [ ! -f canon.done ]; do
  m=$(stat -c %Y t1655-canon-1020.json 2>/dev/null || echo 0)
  if [ "$m" != "$last" ] && [ "$m" != 0 ]; then sleep 25; d=$(node -e "const s=require('fs').readFileSync('t1655-canon-1020.json','utf8');const i=s.indexOf('\"lastDay\":');console.log(parseInt(s.slice(i+10,i+16)))" 2>/dev/null); cp t1655-canon-1020.json snap-day$d.json; last=$(stat -c %Y t1655-canon-1020.json); fi
  sleep 20
done

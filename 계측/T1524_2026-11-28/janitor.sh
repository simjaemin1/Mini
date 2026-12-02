#!/usr/bin/env bash
# 5분마다: 끝난 마디의 로그에서 전쟁 줄만 뽑아 gz 로 남기고 큰 로그를 줄인다(진행 중인 마지막 마디 · 안 끊은 판 로그는 건드리지 않는다)
O=/home/user/t1524-out
if [ -f $O/janitor.pid ] && kill -0 $(cat $O/janitor.pid) 2>/dev/null && grep -q janitor.sh /proc/$(cat $O/janitor.pid)/cmdline 2>/dev/null; then exit 0; fi
echo $$ > $O/janitor.pid
while true; do
  for D in $O/runs/seg-*; do
    [ -f $D/progress.json ] || continue
    ck=$(python3 -c "import json;print(json.load(open('$D/progress.json'))['ck'])")
    for f in $D/seg-*.log; do
      [ -f "$f" ] || continue; b=$(basename $f .log); s=${b#seg-}
      [ "$s" -lt "$ck" ] || continue
      mkdir -p $D/wars
      grep -a "전쟁 day" $f | gzip > $D/wars/$b.war.gz && tail -n 400 $f | gzip > $D/wars/$b.tail.gz && rm -f $f
    done
  done
  sleep 300
done

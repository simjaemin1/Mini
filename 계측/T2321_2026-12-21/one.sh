#!/bin/bash
# one.sh <lane> <tag> <harness...> — run each harness alone in its own net namespace, log to <name>.<tag>.log
L=$1; T=$2; shift 2; S=/home/user/sweep; cd /home/user/Mini
for f in "$@"; do n=$(basename "$f" .js); t0=$(date +%s)
  unshare -n bash -c "python3 /tmp/loup.py >/dev/null && LIB_PORT_DIR=/tmp/lp-$L TIMEOUT_SEC=1500 bash scripts/run-regress.sh $n.js" > $S/$n.$T.log 2>&1
  printf "%s\t%s\t%s\t%s\n" "$n" "$T" "$?" "$(( $(date +%s)-t0 ))" >> $S/reruns.tsv
done

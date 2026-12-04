#!/bin/bash
# Independent session owns the sole timed baseline and records its real rc.
set -u
cd /workspace/Mini-T1531 || exit 2
out=$1
supervisor_inner_pid=$BASHPID
echo "$supervisor_inner_pid" > "$out/400-supervisor-inner.pid"
ps -o sid= -p "$supervisor_inner_pid" | tr -d '[:space:]' > "$out/400-supervisor.sid"
ps -o pid,ppid,pgid,sid,stat,args -p "$supervisor_inner_pid" > "$out/400-supervisor-process.txt"
baseline_start_ns=$(date +%s%N)
echo "$baseline_start_ns" > "$out/400-start-ns.txt"
T1621_POP_OUT="$out/400-pop.json" NODE_OPTIONS="--require $out/pop-hook.js" timeout -k 5 3600 node scripts/server-baseline-check.js 계측/T1621_2026-12-04/PROPOSED-pop-current.json --vclock --plan 1020:400 > "$out/baseline400.log" 2>&1 &
timeout_pid=$!
echo "$timeout_pid" > "$out/400-timeout.pid"
timeout_pgid=''
for ((probe=0;probe<10;probe++)); do
 timeout_pgid=$(ps -o pgid= -p "$timeout_pid" | tr -d '[:space:]')
 [ "$timeout_pgid" = "$timeout_pid" ] && break
 sleep 0.01
done
echo "$timeout_pgid" > "$out/400-timeout.pgid"
ps -o pid,ppid,pgid,sid,stat,args -p "$timeout_pid" > "$out/400-timeout-process.txt"
wait "$timeout_pid"
rc=$?
date +%s%N > "$out/400-end-ns.txt"
echo "$rc" > "$out/400.exit"
printf 'rc=%s\n' "$rc" > "$out/400.done"
date -u +%FT%TZ >> "$out/400.done"
exit "$rc"

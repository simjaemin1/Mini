#!/bin/bash
# Independent session owns the sole timed baseline and records its real rc.
set -u
cd /workspace/Mini-T1531 || exit 2
out=$1
supervisor_inner_pid=$BASHPID
echo "$supervisor_inner_pid" > "$out/60-supervisor-inner.pid"
ps -o sid= -p "$supervisor_inner_pid" | tr -d '[:space:]' > "$out/60-supervisor.sid"
ps -o pid,ppid,pgid,sid,stat,args -p "$supervisor_inner_pid" > "$out/60-supervisor-process.txt"
baseline_start_ns=$(date +%s%N)
echo "$baseline_start_ns" > "$out/60-start-ns.txt"
timeout -k 5 1790 node scripts/server-baseline-check.js 계측/서버기준선_2026-11-18.json --vclock --plan 1020:60 > "$out/baseline60.log" 2>&1 &
timeout_pid=$!
echo "$timeout_pid" > "$out/60-timeout.pid"
timeout_pgid=''
for ((probe=0;probe<10;probe++)); do
 timeout_pgid=$(ps -o pgid= -p "$timeout_pid" | tr -d '[:space:]')
 [ "$timeout_pgid" = "$timeout_pid" ] && break
 sleep 0.01
done
echo "$timeout_pgid" > "$out/60-timeout.pgid"
ps -o pid,ppid,pgid,sid,stat,args -p "$timeout_pid" > "$out/60-timeout-process.txt"
wait "$timeout_pid"
rc=$?
date +%s%N > "$out/60-end-ns.txt"
echo "$rc" > "$out/60.exit"
printf 'rc=%s\n' "$rc" > "$out/60.done"
date -u +%FT%TZ >> "$out/60.done"
exit "$rc"

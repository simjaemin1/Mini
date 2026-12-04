#!/bin/bash
# Independent session owns the sole timed baseline and records its real rc.
set -u
cd /workspace/Mini-T1531 || exit 2
out=$1
export T1608_PROFILE_OUT="$out/profile5/zone.cpuprofile"
export NODE_OPTIONS="-r /workspace/Mini-T1531/계측/T1608_2026-12-04/cpu-profile-hook.js"
supervisor_inner_pid=$BASHPID
echo "$supervisor_inner_pid" > "$out/profile5-supervisor-inner.pid"
ps -o sid= -p "$supervisor_inner_pid" | tr -d '[:space:]' > "$out/profile5-supervisor.sid"
ps -o pid,ppid,pgid,sid,stat,args -p "$supervisor_inner_pid" > "$out/profile5-supervisor-process.txt"
baseline_start_ns=$(date +%s%N)
echo "$baseline_start_ns" > "$out/profile5-start-ns.txt"
timeout -k 5 1790 node scripts/server-baseline-check.js 계측/서버기준선_2026-11-18.json --vclock --plan 1020:5 > "$out/baselineprofile5.log" 2>&1 &
timeout_pid=$!
echo "$timeout_pid" > "$out/profile5-timeout.pid"
timeout_pgid=''
for ((probe=0;probe<10;probe++)); do
 timeout_pgid=$(ps -o pgid= -p "$timeout_pid" | tr -d '[:space:]')
 [ "$timeout_pgid" = "$timeout_pid" ] && break
 sleep 0.01
done
echo "$timeout_pgid" > "$out/profile5-timeout.pgid"
ps -o pid,ppid,pgid,sid,stat,args -p "$timeout_pid" > "$out/profile5-timeout-process.txt"
wait "$timeout_pid"
rc=$?
date +%s%N > "$out/profile5-end-ns.txt"
echo "$rc" > "$out/profile5.exit"
printf 'rc=%s\n' "$rc" > "$out/profile5.done"
date -u +%FT%TZ >> "$out/profile5.done"
exit "$rc"

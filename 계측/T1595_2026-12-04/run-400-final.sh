#!/bin/bash
cd /workspace/Mini-T1531 || exit 2
out=계측/T1595_2026-12-04
export PATH=/workspace/scratch/node-v22.23.4-linux-x64/bin:$PATH
{
 date -u +%FT%T
 node --version
 git rev-parse HEAD
 sha256sum server/villages.js server/bandits.js server/war-snapshot-host.js
 cat /sys/fs/cgroup/cpu.max
 cat /sys/fs/cgroup/cpu.stat
 ps -eo pid,ppid,pgid,stat,pcpu,etime,args --sort=-pcpu | head -10
} > "$out/400-final-start.txt"
timeout -k 5 1790 node scripts/server-baseline-check.js 계측/서버기준선_2026-11-18.json --vclock --plan 1020:400 > "$out/baseline400-final.log" 2>&1 &
run_pid=$!
printf '%s\n' "$run_pid" > "$out/400-final-timeout.pid"
wait "$run_pid"
run_rc=$?
printf '%s\n' "$run_rc" > "$out/400-final.exit"
{
 date -u +%FT%T
 sha256sum server/villages.js server/bandits.js server/war-snapshot-host.js
 cat /sys/fs/cgroup/cpu.stat
 ps -eo pid,ppid,pgid,stat,etime,args | awk -v owned="$run_pid" '$3 == owned'
} > "$out/400-final-end.txt"
# The timeout creates this task's own process group. Clean up only that group.
if kill -0 -- "-$run_pid" 2>/dev/null; then
 kill -TERM -- "-$run_pid" 2>/dev/null || true
 sleep 3
 kill -KILL -- "-$run_pid" 2>/dev/null || true
fi
printf 'rc=%s\n' "$run_rc" > "$out/400-final.done"

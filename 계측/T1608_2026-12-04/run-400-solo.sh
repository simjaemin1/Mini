#!/bin/bash
set -u
cd /workspace/Mini-T1531 || exit 2
export PATH=/workspace/scratch/node-v22.23.4-linux-x64/bin:$PATH
out=계측/T1608_2026-12-04
# Exactly one invocation; all shorter local runs must already have ended.
[ ! -e "$out/400.started" ] || exit 91
python3 - <<'PY'
import subprocess,sys
rows=subprocess.check_output(['ps','-eo','comm,args'],text=True).splitlines()
active=[r for r in rows if r.split(None,1)[0]=='node' and any(k in r for k in ['server/zone.js','t1308-long-run.js','server-baseline-check.js'])]
if active:
 print('active local simulation children:',*active,sep='\n');sys.exit(92)
PY
[ "$?" = 0 ] || exit 92
date -u +%FT%TZ > "$out/400.started"
{
 date -u +%FT%TZ
 node --version
 git rev-parse HEAD
 sha256sum server/villages.js server/zone.js server/bandits.js server/war-snapshot-host.js
 cat /sys/fs/cgroup/cpu.max
 cat /sys/fs/cgroup/memory.max
 cat /sys/fs/cgroup/cpu.stat
 ps -eo pid,ppid,pgid,stat,pcpu,etime,args --sort=-pcpu | head -10
} > "$out/400-start.txt"
timeout -k 5 1790 node scripts/server-baseline-check.js 계측/서버기준선_2026-11-18.json --vclock --plan 1020:400 > "$out/baseline400.log" 2>&1 &
run_pid=$!
echo "$run_pid" > "$out/400-timeout.pid"
wait "$run_pid"
rc=$?
echo "$rc" > "$out/400.exit"
{
 date -u +%FT%TZ
 sha256sum server/villages.js server/zone.js server/bandits.js server/war-snapshot-host.js
 cat /sys/fs/cgroup/cpu.stat
 ps -eo pid,ppid,pgid,stat,etime,args | awk -v owned="$run_pid" '$3 == owned'
} > "$out/400-end.txt"
if kill -0 -- "-$run_pid" 2>/dev/null; then
 kill -TERM -- "-$run_pid" 2>/dev/null || true
 sleep 2
 kill -KILL -- "-$run_pid" 2>/dev/null || true
fi
ps -eo pid,ppid,pgid,stat,etime,args | awk -v owned="$run_pid" '$3 == owned' > "$out/400-children-after.txt"
printf 'rc=%s\n' "$rc" > "$out/400.done"

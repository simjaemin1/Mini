#!/bin/bash
set -u
cd /workspace/Mini-T1531 || exit 2
export PATH=/workspace/scratch/node-v22.23.4-linux-x64/bin:$PATH
out=/workspace/Mini-T1531/계측/T1608_2026-12-04
# Exactly one invocation; all shorter local runs must already have ended.
[ ! -e "$out/profile5.started" ] || exit 91
python3 - <<'PY'
import subprocess,sys
rows=subprocess.check_output(['ps','-eo','comm,args'],text=True).splitlines()
active=[r for r in rows if r.split(None,1)[0]=='node' and any(k in r for k in ['server/zone.js','t1308-long-run.js','server-baseline-check.js'])]
if active:
 print('active local simulation children:',*active,sep='\n');sys.exit(92)
PY
[ "$?" = 0 ] || exit 92
date -u +%FT%TZ > "$out/profile5.started"
{
 date -u +%FT%TZ
 node --version
 git rev-parse HEAD
 sha256sum server/villages.js server/zone.js server/bandits.js server/war-snapshot-host.js server/village-site-rows.js server/zone-local-db.js
 df -h /workspace
 cat /sys/fs/cgroup/cpu.max
 cat /sys/fs/cgroup/memory.max
 cat /sys/fs/cgroup/cpu.stat
 ps -eo pid,ppid,pgid,stat,pcpu,etime,args --sort=-pcpu | head -10
} > "$out/profile5-start.txt"
setsid bash "$out/profile5-supervisor.sh" "$out" &
supervisor_pid=$!
echo "$supervisor_pid" > "$out/profile5-supervisor.pid"
wait "$supervisor_pid"
rc=$?
echo "$rc" > "$out/profile5-supervisor.exit"
{
 date -u +%FT%TZ
 sha256sum server/villages.js server/zone.js server/bandits.js server/war-snapshot-host.js server/village-site-rows.js server/zone-local-db.js
 cat /sys/fs/cgroup/cpu.stat
} > "$out/profile5-end.txt"
python3 - "$out" <<'PY'
from pathlib import Path
import os,signal,subprocess,sys,time
out=Path(sys.argv[1]);sid=int((out/'profile5-supervisor.sid').read_text());pgid=int((out/'profile5-timeout.pgid').read_text())
assert pgid==int((out/'profile5-timeout.pid').read_text()),'GNU timeout must own its recorded process group'
def owned():
 rows=[]
 for line in subprocess.check_output(['ps','-eo','pid,ppid,pgid,sid,stat,args'],text=True).splitlines()[1:]:
  fields=line.split(None,5)
  if len(fields)>=5 and int(fields[2])==pgid and int(fields[3])==sid:rows.append(line)
 return rows
rows=owned();(out/'profile5-children-before.txt').write_text('\n'.join(rows))
if any('Z' not in row.split(None,5)[4] for row in rows):
 try:os.killpg(pgid,signal.SIGTERM)
 except ProcessLookupError:pass
 time.sleep(1)
 if any('Z' not in row.split(None,5)[4] for row in owned()):
  try:os.killpg(pgid,signal.SIGKILL)
  except ProcessLookupError:pass
(out/'profile5-children-after.txt').write_text('\n'.join(owned()))
PY
printf 'supervisor_rc=%s\n' "$rc" > "$out/profile5.verified"
exit "$rc"

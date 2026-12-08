#!/bin/bash
# Invoke only after both original-source 400-day boards and audits have exited.
set -eu
cd /workspace/Mini-T1531
export PATH=/workspace/scratch/node-v22.23.4-linux-x64/bin:$PATH
out=계측/T1704_2026-12-08
python3 - <<'PY'
import json,hashlib,subprocess
from pathlib import Path
p=Path('계측/T1704_2026-12-08')
for seed in ('7','42'):
 s=json.loads((p/('baseline'+seed+'-summary.json')).read_text());assert s['candidateWritten'] and s['cells']==20400 and not s['countErrors'] and not s['otherFields'] and not s['economicDifferentDays'] and s['actualRc']==0 and s['sourcesUnchanged']
for name,h in json.loads((p/'baseline7.started').read_text())['sources'].items():assert hashlib.sha256(Path(name).read_bytes()).hexdigest()==h,name
rows=subprocess.check_output(['ps','-eo','comm,args'],text=True).splitlines()
assert not [r for r in rows if r.startswith('node ') and any(s in r for s in ('server/zone.js','server/central.js','server-baseline-check.js','t1308-long-run.js'))]
PY
git apply --check "$out/clear-once.patch"
git apply "$out/clear-once.patch"
cp "$out/proposed-test-t1704-clear-once.js" scripts/test-t1704-clear-once.js
node --check server/villages.js
node --check server/zone-local-db.js
node scripts/test-t1704-clear-once.js > "$out/harness.txt" 2>&1 || { cat "$out/harness.txt"; exit 1; }
cat "$out/harness.txt"
node scripts/test-harness-lint.js > "$out/harness-lint.txt" 2>&1 || { tail -35 "$out/harness-lint.txt"; exit 1; }
cp scripts/ci-class.json "$out/ci-class-before.json"
node scripts/ci-class.js --static > "$out/class-static.txt" 2>&1
python3 - <<'PY'
import json
from pathlib import Path
p=Path('scripts/ci-class.json');now=json.loads(p.read_text());old=json.loads(Path('계측/T1704_2026-12-08/ci-class-before.json').read_text())
assert 'test-t1704-clear-once.js' in now['rows']
row=now['rows']['test-t1704-clear-once.js'];now['rows']=old['rows'];now['rows']['test-t1704-clear-once.js']=row;p.write_text(json.dumps(now,ensure_ascii=False,indent=1)+'\n')
PY
node scripts/ci-class.js --measure --only test-t1704-clear-once.js > "$out/class-measure.txt" 2>&1
node scripts/ci-class.js --write-yml --shards 6 --srv-shards 3 > "$out/class-generate.txt" 2>&1
node scripts/test-ci-list.js > "$out/ci-list.txt" 2>&1 || { cat "$out/ci-list.txt"; exit 1; }
python3 - <<'PY'
import json
from pathlib import Path
old=json.loads(Path('계측/T1704_2026-12-08/ci-class-before.json').read_text())['rows'];now=json.loads(Path('scripts/ci-class.json').read_text())['rows']
assert all(now[k]==v for k,v in old.items());assert set(now)-set(old)=={'test-t1704-clear-once.js'}
s=now['test-t1704-clear-once.js'];assert s['same5'] and s['core'];print('existing class rows unchanged; new harness 5/5',s['maxSec'])
PY

#!/usr/bin/env python3
"""Freeze completed interruption replays without changing a world or its method."""
import argparse, gzip, hashlib, json, subprocess, tempfile, time
from pathlib import Path

p = argparse.ArgumentParser(description=__doc__)
p.add_argument('--evidence', type=Path, required=True)
p.add_argument('--runs', type=Path, required=True)
p.add_argument('--wait', action='store_true')
a = p.parse_args()
evidence, runs = a.evidence.resolve(), a.runs.resolve()
checker = Path(__file__).with_name('t1411-recovery-check.py')
record = json.loads((evidence/'interruption.json').read_text())
channels = ('t1274-days', 't1302-days', 't1411-census')

def check(source, output):
    return subprocess.run(['python3', str(checker), '--evidence', str(evidence),
        '--runs', str(source), '--out', str(output)], check=False).returncode

def verify_manifest():
    manifest = json.loads((evidence/'replayed/manifest.json').read_text())
    assert manifest
    for name, row in manifest.items():
        path = (evidence/name).resolve()
        assert path.is_relative_to(evidence/'replayed')
        assert hashlib.sha256(path.read_bytes()).hexdigest() == row['sha256'], name

if (evidence/'replayed').exists():
    verify_manifest()
    with tempfile.TemporaryDirectory(prefix='t1411-replay-check-') as td:
        output = Path(td)/'check.json'
        assert check(evidence/'replayed', output) == 0
        if not (evidence/'replay-check.json').exists():
            output.replace(evidence/'replay-check.json')
    print('Existing frozen replay verified.', flush=True)
    raise SystemExit(0)

with tempfile.TemporaryDirectory(prefix='t1411-replay-live-') as td:
    result = Path(td)/'check.json'
    while True:
        code = check(runs, result)
        if code == 0:
            break
        if code != 2 or not a.wait:
            raise SystemExit(code)
        if any((runs/(name+'.exit.json')).exists() for name in record['cases']):
            raise SystemExit('A case ended before its retained replay was complete; not retrying.')
        time.sleep(55)

with tempfile.TemporaryDirectory(prefix='.replay-freeze-', dir=evidence) as td:
    stage = Path(td)/'replayed'
    manifest = {}
    for name, case in record['cases'].items():
        for channel in channels:
            filename = f"seg-{case['checkpoint']}.json.{channel}.jsonl"
            old = evidence/name/(filename+'.gz')
            if not old.exists():
                continue
            with gzip.open(old, 'rt') as f:
                days = {json.loads(line)['day'] for line in f if line.strip()}
            source = runs/name/filename
            selected, seen = [], set()
            for line in source.read_bytes().splitlines(keepends=True):
                if not line.endswith(b'\n'):
                    continue
                day = json.loads(line)['day']
                if day in days:
                    assert day not in seen, (name, channel, day)
                    selected.append(line)
                    seen.add(day)
            assert seen == days, (name, channel, days-seen)
            target = stage/name/filename
            target.parent.mkdir(parents=True, exist_ok=True)
            payload = b''.join(selected)
            target.write_bytes(payload)
            manifest['replayed/'+name+'/'+filename] = dict(sourcePath=str(source),
                days=sorted(days), sha256=hashlib.sha256(payload).hexdigest())
    (stage/'manifest.json').write_text(json.dumps(manifest, ensure_ascii=False, indent=1)+'\n')
    # Compare the frozen bytes too; a successful live comparison alone is insufficient.
    assert check(stage, Path(td)/'replay-check.json') == 0
    assert not (evidence/'replayed').exists()
    stage.rename(evidence/'replayed')
    (Path(td)/'replay-check.json').replace(evidence/'replay-check.json')
verify_manifest()
print('Frozen replay and manifest verified; no world changed.', flush=True)

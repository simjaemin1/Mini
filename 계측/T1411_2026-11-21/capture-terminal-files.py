#!/usr/bin/env python3
"""Preserve exited-world files only after the canonical six outcomes exist.

These are terminal files, NOT a new checkpoint or a claim that DB time is730.
No SQLite connection, product import, native world, or process signal is used.
"""
import argparse
import hashlib
import json
import os
import shutil
import time
from datetime import datetime, timezone
from pathlib import Path

NAMES = [f'{arm}-{seed}' for seed in [1020, 7, 42] for arm in ['ON', 'OFF']]
BINARY = ['w.db', 'w.db-wal', 'w.db-shm', 'state.json']
sha = lambda p: hashlib.sha256(p.read_bytes()).hexdigest()
read = lambda p: json.loads(p.read_text())


def capture(source, dest, required=()):
    """Copy a caller-verified inactive directory; reject any changing inputs."""
    names = sorted(set(BINARY + ['progress.json', 'progress.txt']) | set(required))
    expected = {n: sha(source/n) for n in names if (source/n).is_file()}
    assert all(n in expected for n in required), 'required terminal evidence missing'
    if dest.exists():
        record = read(dest/'manifest.json')
        assert record['fileHashes'] == expected, 'terminal source changed after preservation'
        assert all(sha(dest/n) == h for n, h in expected.items()), 'archive changed'
        return record
    dest.parent.mkdir(parents=True, exist_ok=True)
    stage = dest.with_name(dest.name+'.tmp-'+str(os.getpid()))
    assert not stage.exists(), 'unreviewed partial archive'
    try:
        stage.mkdir()
        for n in expected:
            shutil.copyfile(source/n, stage/n)
        assert {n: sha(source/n) for n in names if (source/n).is_file()} == expected, 'source changed during copy'
        assert all(sha(stage/n) == h for n, h in expected.items()), 'copy differs'
        record = dict(fileHashes=expected, absentFiles=[n for n in names if n not in expected],
                      capturedAtUTC=datetime.now(timezone.utc).isoformat(),
                      source=str(source), archive=str(dest), worldsLaunched=0,
                      resumableCheckpoint=False,
                      limits='Exited-process files only. DB/state may lag the final day; no day730 state, identity PASS, or restart equivalence claim.')
        (stage/'manifest.json').write_text(json.dumps(record, ensure_ascii=False, indent=1)+'\n')
        stage.rename(dest)
        return record
    finally:
        if stage.exists():
            shutil.rmtree(stage)


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('--wait', action='store_true')
    a = p.parse_args()
    root = Path('/tmp/t1411')
    repo = Path(__file__).resolve().parents[2]
    destination = Path('/workspace/scratch/t1411/terminal-files')
    while True:
        ready = (root/'campaign.json').is_file() and read(root/'campaign.json')['stage'] == 'worlds-finished'
        ready = ready and all((root/'worlds'/(n+'.exit.json')).is_file() for n in NAMES)
        if ready:
            break
        if not a.wait:
            print(json.dumps(dict(status='pending-six-actual-outcomes', worldsLaunched=0)))
            return
        time.sleep(5)
    # A terminal wrapper/campaign is necessary, and any surviving native fast
    # process is still a veto. Read cmdline only; process environments are private.
    for proc in Path('/proc').iterdir():
        if not proc.name.isdigit():
            continue
        try:
            args = (proc/'cmdline').read_bytes().split(b'\0')
        except FileNotFoundError:
            continue
        except PermissionError:
            continue  # Other UIDs; canonical native processes have readable argv.
        assert str(root/'fast/server/zone.js').encode() not in args, 'native world still alive'
    manifest = read(root/'candidate-manifest.json')
    for f, h in manifest['featureSource'].items():
        assert sha(root/'fast'/f) == sha(repo/f) == h, f
    records = {}
    for n in NAMES:
        d = root/'worlds'/n
        progress = read(d/'progress.json')
        outcome = read(root/'worlds'/(n+'.exit.json'))
        launch = read(root/'worlds'/(n+'.launch.json'))
        assert progress['days'] == launch['days'] == 730
        assert progress['every'] == launch['every'] == 10
        assert launch['seed'] == int(n.split('-')[1]) and launch['arm'] == n.split('-')[0]
        assert launch['source'] == {f: h for f, h in manifest['featureSource'].items() if f != 'sim/economy-sim.js'}
        assert progress['env']['VILLAGE_NPC_CAP'] == 'Infinity'
        assert progress['env']['VILLAGE_DAY_MS'] == '1440000'
        assert outcome['exit'] != 0 or (progress['done'] and progress['ck'] == 730)
        files = capture(d, destination/n, required=['progress.json']+(['w.db'] if outcome['exit'] == 0 else []))
        records[n] = dict(**files, actualWrapperExit=outcome,
                          progressDone=progress['done'], progressDay=progress['ck'],
                          launch=launch)
    out = repo/'계측/T1411_2026-11-21/terminal-files.json'
    out.write_text(json.dumps(dict(kind='six-actual-exited-world-files',
        worldsLaunched=0, featureSource=manifest['featureSource'], cases=records),
        ensure_ascii=False, indent=1)+'\n')
    print(json.dumps(dict(status='preserved-exited-files', cases=len(records), worldsLaunched=0)))


if __name__ == '__main__':
    main()

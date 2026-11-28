#!/usr/bin/env python3
"""Tiny file controls for terminal preservation; no product or SQLite execution."""
import importlib.util
import hashlib
import json
import tempfile
from pathlib import Path
from unittest.mock import patch

here = Path(__file__).resolve().parent
script = here/'capture-terminal-files.py'
spec = importlib.util.spec_from_file_location('terminal_capture', script)
m = importlib.util.module_from_spec(spec)
spec.loader.exec_module(m)


def rejected(fn):
    try:
        fn()
    except AssertionError:
        return
    raise AssertionError('unsafe preservation accepted')


with tempfile.TemporaryDirectory(prefix='t1411-terminal-fixture-') as tmp:
    root = Path(tmp)
    src = root/'source'
    src.mkdir()
    (src/'progress.json').write_text('{"done":true}')
    (src/'w.db').write_bytes(b'toy database bytes')
    (src/'w.db-wal').write_bytes(b'toy WAL-only change')
    dest = root/'copy'
    first = m.capture(src, dest, required=['progress.json'])
    assert first == m.capture(src, dest, required=['progress.json'])
    assert 'state.json' in first['absentFiles']
    assert (dest/'w.db-wal').read_bytes() == b'toy WAL-only change'
    (src/'w.db-wal').write_bytes(b'changed toy WAL')
    rejected(lambda: m.capture(src, dest, required=['progress.json']))
    (src/'w.db-wal').write_bytes(b'toy WAL-only change')
    (dest/'w.db').write_bytes(b'tampered archive')
    rejected(lambda: m.capture(src, dest, required=['progress.json']))
    rejected(lambda: m.capture(src, root/'missing', required=['not-here.json']))
    assert not (root/'missing').exists()
    original = m.shutil.copyfile
    def mutate_during_copy(a, b):
        original(a, b)
        if a.name == 'w.db':
            (src/'w.db-wal').write_bytes(b'changed while copying')
    with patch.object(m.shutil, 'copyfile', side_effect=mutate_during_copy):
        rejected(lambda: m.capture(src, root/'unstable', required=['progress.json']))
    assert not (root/'unstable').exists() and not list(root.glob('unstable.tmp-*'))

result = dict(scope='tiny file preservation controls; not a product harness, bait, SQLite read, or world',
              worldsLaunched=0, captureScriptSha256=hashlib.sha256(script.read_bytes()).hexdigest(),
              controls={'repeatAndOptionalAbsence':True, 'walOnlyChangeRejected':True,
                        'archiveTamperingRejected':True, 'missingRequiredRejected':True,
                        'sourceChangingDuringCopyRejectedWithoutArchive':True})
(here/'terminal-file-controls.json').write_text(json.dumps(result, indent=1)+'\n')
print(json.dumps(result))

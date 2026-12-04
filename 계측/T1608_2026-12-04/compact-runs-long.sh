#!/bin/bash
set -eu
archive=$1; shift
for d in "$@"; do case "$d" in /workspace/scratch/t1608-*) ;; *) exit 90;; esac; done
args=(); for d in "$@"; do args+=("${d#/workspace/scratch/}"); done
tar -I 'zstd -3 --long=29 -T1' -cf "$archive" -C /workspace/scratch "${args[@]}"
zstd --long=29 -tq "$archive"
python3 - "$@" <<'PY'
from pathlib import Path
import sys,shutil,json
for arg in sys.argv[1:]:
 d=Path(arg);assert json.loads((d/'progress.json').read_text())['done']
 for k in ['ck','tmp']:
  if (d/k).exists():shutil.rmtree(d/k)
 for pat in ['w.db*','cut.db*']:
  for p in d.glob(pat):p.unlink()
 for p in (d/'obs').iterdir():
  if p.name!='day-1020.jsonl':p.unlink()
PY
sha256sum "$archive"
df -h /workspace

#!/bin/bash
# Lossless repack of this card's completed archives only. Decode with
# zstd --long=29, or tar -I 'zstd --long=29 -d'. Never run during final400.
set -euo pipefail
cd /workspace/Mini-T1531
for stem in t1608-double-d60-before t1608-corner-phase-final t1608-verify-first t1608-verify-second; do
 src=/workspace/scratch/$stem.tar.zst
 dst=/workspace/scratch/$stem.long.tar.zst
 [ -f "$src" ] && [ ! -e "$dst" ]
 zstd -dc "$src" | zstd -q -3 --long=29 -T1 -o "$dst"
 zstd --long=29 -tq "$dst"
 zstd -dc "$src" | sha256sum > /workspace/scratch/t1608-repack-old.sha
 zstd --long=29 -dc "$dst" | sha256sum > /workspace/scratch/t1608-repack-new.sha
 cmp /workspace/scratch/t1608-repack-old.sha /workspace/scratch/t1608-repack-new.sha
 sha256sum "$src" "$dst" >> 계측/T1608_2026-12-04/archive-repack.txt
 cat /workspace/scratch/t1608-repack-new.sha >> 계측/T1608_2026-12-04/archive-repack.txt
 python3 - "$src" "$dst" <<'PY'
from pathlib import Path
import sys
p,q=map(Path,sys.argv[1:]);print('verified lossless bytes',p.name,p.stat().st_size,q.stat().st_size);p.unlink()
PY
done
df -h /workspace

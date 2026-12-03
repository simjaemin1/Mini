#!/usr/bin/env python3
"""Hash immutable Git blobs for read-only preparation tools; never load a product module."""
import hashlib, json, re, subprocess
from pathlib import Path

out=Path(__file__).resolve().parent
root=out.parent.parent
base='0e2ae3916acdb7380b7eb615a0f3c85d2b41f61d'
listed=subprocess.check_output(['git','ls-tree','-rz','--name-only',base,'--','scripts'],cwd=root).decode().split('\0')
harnesses=sorted(f for f in listed if re.fullmatch(r'scripts/test-[^/]+\.(js|cjs|mjs)',f))
assert harnesses==(out/'harness-files.txt').read_text().splitlines()
files=sorted(harnesses+['sim/economy-sim.js','sim/economy-sim-v2.js','sim/war-core.js',
    'server/villages.js','server/zone.js','server/stone-uses.js','lab/전쟁실험실.html','sim/economy-engine.browser.js',
    'scripts/t176-ab.js','sim/build-econ-bundle.js'])
assert len(files)==len(set(files))
hashes={}
for file in files:
    blob=subprocess.check_output(['git','show',base+':'+file],cwd=root)
    hashes[file]=hashlib.sha256(blob).hexdigest()
(out/'fixed-input-hashes.json').write_text(json.dumps(dict(base=base,
    scope='Immutable Git blob hashes, not hashes adopted from a potentially changed working tree.',
    worldsLaunched=0,files=hashes),ensure_ascii=False,indent=1)+'\n')
print(json.dumps(dict(fixedGitBlobs=len(hashes),worldsLaunched=0)))

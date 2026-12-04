#!/usr/bin/env python3
"""Archive only completed T1628 raw outputs, preserving uncompressed SHA/bytes."""
import gzip,hashlib,json,sys
from pathlib import Path
out=Path(__file__).resolve().parent
label,*names=sys.argv[1:]
assert (out/(label+'.done')).exists(), 'completion required before archival'
rows=[]
for name in names:
 p=Path(name).resolve();assert p.is_file()
 assert str(p).startswith(str(out)+'/') or (p.parent.name.startswith('sbc-') and p.parent.parent==Path('/tmp'))
 raw=p.read_bytes();dst=out/(label+'-raw-'+p.name+'.gz');enc=gzip.compress(raw,mtime=0);dst.write_bytes(enc)
 restored=gzip.decompress(dst.read_bytes());assert restored==raw
 rows.append(dict(original=str(p),archive=dst.name,bytes=len(raw),compressedBytes=len(enc),sha256=hashlib.sha256(raw).hexdigest(),compressedSHA256=hashlib.sha256(enc).hexdigest(),lossless=True))
(out/(label+'-raw-manifest.json')).write_text(json.dumps(rows,ensure_ascii=False,indent=2)+'\n')
print(json.dumps(dict(label=label,files=len(rows),bytes=sum(r['bytes'] for r in rows),compressedBytes=sum(r['compressedBytes'] for r in rows))))

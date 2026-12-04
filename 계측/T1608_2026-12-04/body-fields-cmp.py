import json,re,sys,collections,pathlib,subprocess
root=pathlib.Path(sys.argv[1]);tag=sys.argv[2];out=[]
for day in map(int,sys.argv[3].split(',')):
 ap=root/'u'/f'obs/dump-1020-d{day}-u.json'
 if ap.exists():a=json.loads(ap.read_text())
 else:
  archive=sys.argv[4] if len(sys.argv)>4 else '/workspace/scratch/t1608-corpse-final-full.tar.zst'
  member=str(ap.resolve().relative_to('/workspace/scratch'));decoder='zstd --long=29 -d' if '.long.' in archive else 'zstd -d'
  proc=subprocess.Popen(['tar','-I',decoder,'-xOf',archive,member],stdout=subprocess.PIPE);a=json.load(proc.stdout);assert proc.wait()==0
 b=json.loads((root/tag/f'obs/dump-1020-d{day}-{tag}.json').read_text());keys={k for k in a.keys()|b.keys() if k.startswith('P[')}
 ds=[(k,a.get(k),b.get(k)) for k in keys if a.get(k)!=b.get(k)]
 scalar=[r for r in ds if not re.fullmatch(r'P\[[^]]+\]',r[0])]
 bad=[r for r in scalar if not (r[0].endswith('.playerId') or r[0].endswith('._t1145S'))]
 groups=collections.Counter(k.split('].',1)[-1].split('[')[0].split('.')[0] for k,_,_ in scalar)
 out.append({'tag':tag,'day':day,'rawPdifferences':len(ds),'scalarGroups':dict(groups),'canonicalDifferences':len(bad),'samples':bad[:10]})
print(json.dumps(out,ensure_ascii=False,indent=2))
assert all(r['canonicalDifferences']==0 for r in out),'actual expanded body fields diverged'

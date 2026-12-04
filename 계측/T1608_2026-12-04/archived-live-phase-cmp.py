import json,subprocess,re,collections,pathlib

def read(archive,member,long=False):
 p=subprocess.Popen(['tar','-I','zstd '+('--long=29 ' if long else '')+'-d','-xOf',archive,member],stdout=subprocess.PIPE);r=json.load(p.stdout);assert p.wait()==0;return r
A=read('/workspace/scratch/t1608-corpse-final-full.tar.zst','t1608-corpse-final/runs/u/obs/dump-1020-d60-u.json')
B=read('/workspace/scratch/t1608-corpse-lastframe.long.tar.zst','t1608-corpse-corners/runs/lastframe/obs/dump-1020-d60-lastframe-first.json',True)
diff=[(k,A.get(k),B.get(k)) for k in A.keys()|B.keys() if A.get(k)!=B.get(k)]
body=[r for r in diff if r[0].startswith('P[') and not re.fullmatch(r'P\[[^]]+\]',r[0]) and not (r[0].endswith('.playerId') or r[0].endswith('._t1145S'))]
world=[r for r in diff if r[0].startswith('V[') and not re.fullmatch(r'V\[[^]]+\]',r[0])]
audit=[json.loads(l) for l in pathlib.Path('/workspace/scratch/t1608-corpse-corners/runs/lastframe/audit.jsonl').read_text().splitlines()]
pre=next(r for r in audit if r['stage']=='pre-shutdown' and r['day']==60);boot=next(r for r in audit if r['stage']=='boot' and r['day']==60)
print(json.dumps({'scope':'NOCUT diagnostic only; raw exit after SIGTERM is retained, first live boot compared separately','canonicalBodyDiff':len(body),'bodySamples':body[:5],'villageExpandedDiff':len(world),'villageSamples':world[:5],'savedVersusBootBodyGraphExact':pre['bodyGraph']==boot['bodyGraph'],'shutdownFrames':pre['frames'],'exitFrames':next(r['frames'] for r in audit if r['stage']=='exit' and r['day']==60)},ensure_ascii=False,indent=2))

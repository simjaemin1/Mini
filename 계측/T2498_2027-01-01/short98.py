import json,sys
R=[]
for f in sys.argv[1:]: R+=[json.loads(l) for l in open(f)]
N=[k for k in R[0] if isinstance(R[0][k],dict)]
for n in N:
  o=[n]
  for s in ['봄','여름','가을','겨울']:
    q=[r for r in R if r['season']==s and 'T' in r.get(n,{}) and 'T' in r[N[0]]]
    o.append(f"{s} {sum(r[n]['min'] for r in q)/len(q):.1f}분 급{sum(r[n]['stage2'] for r in q)} 늦{sum(r[n]['min']>r[N[0]]['min']+1 for r in q)}")
  v={}
  for r in R:
    if 'T' in r.get(n,{}) and 'T' in r[N[0]]: v.setdefault(r['season']+r['v'],[]).append(r[n]['min']-r[N[0]]['min'])
  o.append('늦은 마을 '+' '.join(f'{k}{sum(x)/len(x):.1f}' for k,x in v.items() if sum(x)/len(x)>1)); print(' | '.join(o))

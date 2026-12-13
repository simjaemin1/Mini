import json,sys
def rows(fn):
  L=[json.loads(l) for l in open(fn)]; out=[]
  for e in L:
    if e['k']!='end' or not e.get('kill') and e['why']!='rout': 
      if e['k']!='end': continue
    if e['k']!='end': continue
    kA=sum(v for k,v in (e.get('kill') or {}).items() if k.startswith('A')); kB=sum(v for k,v in (e.get('kill') or {}).items() if k.startswith('B'))
    nA=e['alive'][0]+kA; nB=e['alive'][1]+kB
    if nB==0: continue   # 맞붙지 않은 철수(withdrawQuiet)
    out.append(dict(id=e['id'],pair=f"{e['atk']}→{e['def']}",day=e['day'],nA=nA,nB=nB,r=round(nA/nB,2),win=e['winner'],why=e['why'],dA=kA,dB=kB))
  return out
for fn in sys.argv[1:]:
  R=sorted(rows(fn),key=lambda x:-x['r'])
  print('##',fn,len(R),'battles · atk ahead',sum(1 for x in R if x['r']>1),'· atk wins',sum(1 for x in R if x['win']=='A'))
  for x in R: print('  ',x)

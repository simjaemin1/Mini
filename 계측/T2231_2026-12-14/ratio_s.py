import json,sys
for fn in sys.argv[1:]:
  M={}
  for l in open(fn):
    e=json.loads(l)
    if e['k']!='s': continue
    for b in e.get('bodies',[]):
      if not b.get('fight'): continue
      m=M.setdefault(b['id'],dict(pair=f"{b['atk']}→{b['def']}",day=e['day'],A=0,B=0))
      m['A']=max(m['A'],b.get('aA',0)); m['B']=max(m['B'],b.get('aB',0))
  R=[(k,v) for k,v in M.items() if v['B']>0]
  R.sort(key=lambda x:-x[1]['A']/x[1]['B'])
  print('##',fn,len(R),'맞붙음 · 치는 쪽이 많음',sum(1 for k,v in R if v['A']>v['B']))
  for k,v in R: print('   ',k,v['pair'],v['day'],v['A'],v['B'],round(v['A']/v['B'],2))

import json,sys
def obs(fn):
  rows=[json.loads(l) for l in open(fn)]
  days={r['day']:r['sec'] for r in rows if r['k']=='day'}
  B={}
  for r in rows:
    if r['k']!='s': continue
    for b in r['bodies']:
      x=B.setdefault(b['id'],{'atk':b['atk'],'def':b['def'],'d0':r['day'],'fight':False})
      x['d1']=r['day']; x['ended']=b.get('ended'); x['ph']=b.get('ph')
      if b.get('fight'): x['fight']=True; x.setdefault('f0',r['day']); x['f1']=r['day']; x['aA']=b.get('aA'); x['aB']=b.get('aB')
  lastday=max(days) if days else None
  fights=[(k,v) for k,v in B.items() if v['fight']]
  open_=[(k,v) for k,v in fights if not v['ended'] and v['d1']>=lastday]
  long_=[(k,v) for k,v in fights if v['f1']-v['f0']>=3]
  over60=sum(1 for s in days.values() if s>60)
  return dict(lastday=lastday,bodies=len(B),fights=len(fights),open=[(k,v['atk'],v['def'],v['f0']) for k,v in open_],long=[(k,v['atk'],v['def'],v['f0'],v['f1']) for k,v in long_],over60=over60,sec=round(sum(days.values())),max=max(days.values()) if days else 0)
for fn in sys.argv[1:]: print(fn, json.dumps(obs(fn),ensure_ascii=False))

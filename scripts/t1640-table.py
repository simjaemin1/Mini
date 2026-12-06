#!/usr/bin/env python3
"""Aggregate recorded observations; no product calculation or simulation."""
import json,pathlib,collections
P=pathlib.Path('계측/T1640_2026-12-06')
rows=[json.loads(s) for s in (P/'days.jsonl').read_text().splitlines()]
meta=json.loads((P/'days.jsonl.meta.json').read_text())
out={'meta':meta,'villages':{}}
for name in ['농촌14','임업5','광산1']:
 R=[r for r in rows if r['name']==name and 0 <= r['day'] < 200]
 assert R, name+' no rows'
 assert len({r['day'] for r in R})==len(R),name+' duplicate day'
 z={'observedDays':len(R),'firstDay':min(r['day'] for r in R),'lastDay':max(r['day'] for r in R)}
 for k in ['assigned','arrived','worked','chosen','noChoice','lifeCalls','heldKg','deliveredKg']:
  z[k]=sum(r[k] for r in R)
 for k in ['acts','attempts','labels']:
  c=collections.Counter()
  for r in R:c.update(r[k])
  z[k]=dict(c)
 z['bodyDays']=sum(r['bodies'] for r in R)
 z['econFarmerDays']=sum(r['econFarmers'] for r in R)
 flows=[r['flow'] for r in R if 'flow' in r]
 prod=collections.Counter()
 for f in flows:prod.update(f['production'])
 z['productionByItem']=dict(prod)
 z['foodProductionEq']=sum(f['foodProd'] for f in flows)
 z['finalFlow']=flows[-1] if flows else None
 z['zeroFarmerDays']=[r['day'] for r in R if r['econFarmers']==0]
 z['actualInflowDays']={k:[r['day'] for r in R if r.get('flow',{}).get('production',{}).get(k,0)>0] for k in ['food','meat','fish','berries','vegetables','mushroom']}
 z['lastHarvestCarryKg']=R[-1]['carryKg']
 assert z['worked']<=z['arrived'],name+' worked greater arrived'
 out['villages'][name]=z
(P/'table.json').write_text(json.dumps(out,ensure_ascii=False,indent=2))
print(json.dumps({'day':meta['day'],'cap':meta['cap'],'villages':{n:{k:v[k] for k in ['observedDays','assigned','arrived','worked','heldKg','deliveredKg']} for n,v in out['villages'].items()}},ensure_ascii=False))

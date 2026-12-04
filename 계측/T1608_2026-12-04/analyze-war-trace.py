import json,sys
from pathlib import Path
root=Path(sys.argv[1])
load=lambda name:[json.loads(x) for x in (root/name/'war-memory.jsonl').read_text().splitlines()]
a,b=load('u46'),load('fight46')
pre=next(x for x in b if x['stage']=='sigterm' and not x['resumed'])
boot=next(x for x in b if x['stage']=='boot' and x['resumed'])
result={'preboot':{},'orderedSets':[],'aliases':[]}
for k in ['econRng','econG','warPrimitives','fights','banditRng','pre']:
 result['preboot'][k]={'same':pre.get(k)==boot.get(k),'warm':pre.get(k),'cold':boot.get(k)}
for x,y in zip(pre['sets'],boot['sets']):
 for k in ['farm','dry','terr','farmArr','reach','near']:
  if x.get(k)!=y.get(k):
   q={'id':x['id'],'field':k}
   if k in ['farm','dry','terr','farmArr']:
    q.update(warm=x.get(k),cold=y.get(k))
   result['orderedSets'].append(q)
 if x['aliases']!=y['aliases']:result['aliases'].append({'id':x['id'],'warm':x['aliases'],'cold':y['aliases']})
calls=lambda rows:[{k:v for k,v in r.items() if k!='resumed'} for r in rows if r['stage']=='reach']
aa,bb=calls(a),calls(b)
result['callCounts']=[len(aa),len(bb)]
for i,(x,y) in enumerate(zip(aa,bb)):
 if x!=y:
  result['firstCallDifference']={'index':i,'warm':aa[max(0,i-2):i+4],'cold':bb[max(0,i-2):i+4]};break
print(json.dumps(result,ensure_ascii=False))

import json,sys
for nm in ['hemp','ramie']:
  N=[json.loads(l) for l in open(f'nights-{nm}.jsonl')]; W=[json.loads(l) for l in open(f'winters-{nm}.jsonl')]
  print(f'## {nm}')
  print('| 집 자리 | S | −4.7 | −7.0 | −9.9 | 1밤 | 2밤 | 3밤 |'); print('|---|---|---|---|---|---|---|---|')
  for row,lab in [('center','가운데 집'),('edge','가장자리 집'),('windy','가장 바람 센 집')]:
    for i,S in enumerate(['0','0.05','0.08','0.135']):
      v=[next(x for x in N if x['row']==row and x['S']==S and x['D']==D) for D in (331,3619,29521)]
      cells=[(str(x['morning']) if x['dead'] is None else '죽음') for x in v]
      ws=[]
      for sp in (1,2,3):
        r=[x for x in W if x['row']==row and x['S']==S and x['spell']==sp]; d=sum(1 for x in r if x['dead'])
        ws.append(f"{d}" + (f" ({min(x['hpMin'] for x in r)})" if d==0 else ''))
      print(f"| {lab if i==0 else ''} | {S} | "+' | '.join(cells)+' | '+' | '.join(ws)+' |')

# T2320: 굽는 불까지 걸음 조각 — 손님마다 「구울 불을 찾고」·「걸어서 닿는 … 곁에 서면 모닥불 창으로」 칸이 선 때부터 「불 곁입니다」까지(번마다) · 답 글 바뀐 수
import json,sys
d=json.load(open(sys.argv[1]))
for x in d['guests']:
  eps=[]; cur=None
  for s in x['segs']:
    g=s['guide']
    walking=('구울 불을 찾고' in g) or ('곁에 서면 모닥불 창으로' in g)
    if walking:
      if cur is None: cur={'t0':s['start'],'n':0,'texts':[]}
      cur['n']+=1; cur['texts'].append(g.split('구워 드십시오. ')[-1][:40])
    elif cur is not None:
      cur['t1']=s['start']; cur['to']=g[:30]; eps.append(cur); cur=None
  if cur: cur['t1']=x['segs'][-1].get('end',x['segs'][-1]['start']); cur['to']='끝'; eps.append(cur)
  print('##',x['vname'],'catches',[c[0] for c in x['catches']][:4])
  for e in eps: print(f"  {e['t0']/60:.1f}~{e['t1']/60:.1f} ({(e['t1']-e['t0'])/60:.1f}분) 칸글 {e['n']}번 → {e['to']}")

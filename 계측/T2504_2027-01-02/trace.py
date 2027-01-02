# [T2504] 첫 2분 판의 갈림 — python3 trace.py <판 폴더>… : 손님 광산4 의 광석 물음(낸 때 → 답 온 때 · 값) · 권한 일이 바뀐 때 · 끝에 어디로(흑요석 / 먼 이웃). V=마을 이름
import json,sys,os
V=os.environ.get('V','광산4')
for n in sys.argv[1:]:
  try: d=json.load(open(n+'/run.json'))
  except Exception: print(os.path.basename(n),'?'); continue
  g=[g for g in d['guests'] if g['vname']==V][0]; A=g.get('asks') or []; t0=min(a[0] for h in d['guests'] for a in h.get('asks') or [[9e99]])
  O=[a for a in A if a[1] in('ores','<ores')]; off=None
  s=[(round(x['start']),x['item']) for x in g['segs']]; o=[]
  for x in s:
    if not o or o[-1][1]!=x[1]: o.append(x)
  print('==',os.path.basename(n),'끝:',o[-1][1],'| 부탁 들음',g['ms'].get('부탁 봄'))
  print('   광석',' · '.join('%s%.1f %s'%('답' if a[1][0]=='<' else '물음',(a[0]-t0)/1000,(a[4] if a[1][0]=='<' and len(a)>4 else a[2] if len(a)>2 else '')) for a in O))
  print('   칸',' → '.join('%d %s'%x for x in o))
  if os.environ.get('Q'): print('   다른 손님 걸린 물음',{h['vname']:len([a for a in h['asks'] if a[1][0]!='<']) for h in d['guests']},'기다린 ms',{h['vname']:{k:max(v) for k,v in (h.get('lat') or {}).items()} for h in d['guests']})

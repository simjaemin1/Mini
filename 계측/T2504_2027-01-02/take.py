# [T2504] 첫 2분 판마다 손님 광산4 가 무엇을 잡았나 — python3 take.py <판 폴더>… (V=마을 · K=제 마을 부탁 글자)
#   칸 글만 봄: 제 마을 = 「<K>」를 구해 오라는 칸 · 이웃 = 「… 마을로 가기」 · 붙듦 = 「길을 알아보는 중입니다」
import json,sys,os
V=os.environ.get('V','광산4');K=os.environ.get('K','흑요석')
for n in sys.argv[1:]:
  try: d=json.load(open(n+'/run.json'))
  except Exception: print(os.path.basename(n),'?'); continue
  g=[g for g in d['guests'] if g['vname']==V][0]; A=g.get('asks') or []; L=[]
  for s in g['segs']:
    t=s['guide']; k='붙듦' if '길을 알아보는 중' in t else '이웃 '+s['item'].split()[0] if s['item'].endswith('마을로 가기') and '#' not in s['item'] and V not in s['item'] else '제 마을' if K in t else None
    if k and (not L or L[-1][1]!=k): L.append((round(s['start']),k))
  O=[a for a in A if a[1] in('ores','<ores')]; q=next((a[0] for a in O if a[1]=='ores'),None); r=next((a[0] for a in O if a[1]=='<ores' and len(a)>4 and 'obsidian' in str(a[4])),None); r1=next((a[0] for a in O if a[1]=='<ores'),None)
  f=lambda x:'%.1f'%((x-q)/1000) if x and q else '안 옴'
  print(os.path.basename(n)[4:],'차례',[h['vname'] for h in d['guests']].index(V)+1,'/',len(d['guests']),'| 첫 답',f(r1),'초 · 흑요석 답',f(r),'초 |',' → '.join('%d초 %s'%x for x in L),'| 끝:',L[-1][1] if L else '없음')

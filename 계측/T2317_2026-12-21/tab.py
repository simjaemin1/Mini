import json,sys,re
d=json.load(open(sys.argv[1]))
for x in d['guests']:
  v=x['vname']; eat=x['ms'].get('먹기')
  z=[g for g in x['gauges'] if g['hunger']<=0]; h0=round(z[0]['sec']/60,1) if z else None
  walk=sum(s.get('dur',0) for s in x['segs'] if '조금 걸어 보십시오' in s['guide'] and '둘레에 보이는 먹을 것' in s['guide'] and (not eat or s['start']<eat))
  mx=max(((s.get('dur',0),s['guide'][:50]) for s in x['segs'] if not eat or s['start']<eat), default=(0,''))
  print(f"## {v} 첫먹기 {round(eat/60,1) if eat else None} 허기0 {h0} 조금걸어 {round(walk/60,1)} 최장 {round(mx[0]/60,1)} {mx[1]}")
  if len(sys.argv)>2 and v in sys.argv[2].split(','):
    # pieces: group consecutive segs by kind
    def kind(g):
      if '마을 부탁' in g or '부탁입니다' in g: return '부탁 말'
      if '목이 마릅' in g: return '물'
      if '둘레에 보이는 먹을 것' in g: return '조금 걸어'
      if '갈대' in g and '베십시오' in g or '갈대 물가' in g: return '갈대(풀)'
      if '잔가지 자리' in g or '잔가지를 주우' in g: return '잔가지 걷기'
      if '낚싯대' in g and ('만드십시오' in g or '손에 들' in g): return '낚싯대'
      if '물가' in g or 'Shift F' in g: return '낚기'
      if '화덕' in g or '모닥불' in g or '구울 불' in g or '굽' in g or '구워' in g: return '굽기 · 받기'
      return '그 밖'
    cur=None
    for s in x['segs']:
      if eat and s['start']>eat: break
      k=kind(s['guide'])
      if cur and cur[0]==k: cur[2]=s['start']+s.get('dur',0)
      else:
        if cur: print(f"  {cur[0]} {cur[1]/60:.1f}~{cur[2]/60:.1f} ({(cur[2]-cur[1])/60:.1f})")
        cur=[k,s['start'],s['start']+s.get('dur',0)]
    if cur: print(f"  {cur[0]} {cur[1]/60:.1f}~{cur[2]/60:.1f} ({(cur[2]-cur[1])/60:.1f})")

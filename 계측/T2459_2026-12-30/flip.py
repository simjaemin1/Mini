import json,re,sys,glob,collections
D='해 뜨는 쪽|해 뜨는 남쪽|남쪽|해 지는 남쪽|해 지는 쪽|해 지는 북쪽|북쪽|해 뜨는 북쪽'
rx=re.compile(r'([^.]*?)('+'해 뜨는 쪽|해 뜨는 남쪽|해 뜨는 북쪽|해 지는 쪽|해 지는 남쪽|해 지는 북쪽|남쪽|북쪽'+r')으로 (돌아 )?([\d]+)걸음')
W=D.split('|')
T=collections.defaultdict(lambda:[0,0,0,0])
for f in sys.argv[1:]:
  try:d=json.load(open(f))
  except Exception as e: print(f,e);continue
  for g in (d.get('guests') if isinstance(d,dict) else d):
    h=[]
    for s in g.get('segs',[]):
      m=rx.search(s['guide']); 
      if not m: h=[];continue
      noun=re.sub(r'\d+','#',m.group(1).strip())[-26:]; noun=re.sub(r'(광산|어촌|농촌|임업)#','마을#',noun)
      if m.group(3): noun+=' [돌아]'
      k=(s['item'],noun); w=W.index(m.group(2))
      T[noun][0]+=1
      if h and h[-1][0]==k and h[-1][1]!=w:
        c=(w-h[-1][1])%8; T[noun][1 if c in(1,7) else 2]+=1
        if len(h)>1 and h[-2][1]==w and s['start']-h[-1][2]<=12: T[noun][3]+=1
      if h and h[-1][0]!=k: h=[]
      h.append((k,w,s['start']))
print('글꼴 | 토막 | 옆쪽으로 바뀜 | 두쪽넘게 | 되뒤집힘(12초안)')
for k,v in sorted(T.items(),key=lambda x:-x[1][3])[:40]: print(k,v)

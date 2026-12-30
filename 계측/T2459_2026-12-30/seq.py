import json,re,sys
f,a,b=sys.argv[1],float(sys.argv[2]),float(sys.argv[3])
d=json.load(open(f)); rx=re.compile(r'(해 (?:뜨|지)는 (?:남쪽|북쪽|쪽)|남쪽|북쪽)으로 (?:돌아 )?(\d+)걸음')
for g in d['guests']:
  s=g['segs']; t0=s[0]['start']; last=None;n=0;back=0;h=[];out=[]
  for x in s:
    m=(x['start']-t0)/60
    if not(a<=m<=b) or '마을' not in str(x.get('item'))+x['guide'][:40]: continue
    k=rx.search(x['guide'])
    if not k: continue
    w=k.group(1)
    if not h or h[-1]!=w:
      n+=1
      if len(h)>1 and h[-2]==w: back+=1
      h.append(w)
    out.append((round(m,2),w,k.group(2)))
  print(f[-40:],'줄',len(out),'말 바뀜',max(0,n-1),'되돌아옴',back)
  for o in out: print('  ',*o)

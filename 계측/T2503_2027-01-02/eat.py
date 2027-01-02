import json,sys
W=('먹','굽','구운','낚','물가','막대')
for f in sys.argv[1:]:
  d=json.load(open(f+'/run.json'))
  for g in d['guests']:
    ms=g['ms']; end=ms.get('움집',3600)
    S=g['segs']; t=0;h=0
    for i,s in enumerate(S):
      e=S[i+1]['start'] if i+1<len(S) else 3600
      if s['start']>=end: break
      if any(w in s['item'] for w in W) or '배가 고픕' in s['guide'] or '배를 더' in s['guide']: t+=min(e,end)-s['start']
      if '늦지 않습니다' in s['guide']: h+=1; print('   ',f[-8:],g['vname'],round(s['start']/60,1),s['item'],s['guide'][-60:])
    print(f[-8:],g['vname'],'집 전 먹는 분',round(t/60,1),{k:round(ms[k]/60,1) for k in('부탁 채움','집터','움집') if k in ms},'down',g['downs'],'번',h)

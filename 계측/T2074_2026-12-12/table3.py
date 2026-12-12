import json,sys
DARK=['어촌13','농촌3','어촌15','광산2','광산4','농촌20','어촌3','어촌11']
def b(s): return '1' if s>=0.9999 else ('0.5~1' if s>=0.5 else ('<0.5' if s>0 else 'out'))
ORD=['1','0.5~1','<0.5','out']
def tab(fn,label,only=None):
  r=json.load(open(fn)); V={v['id']:v for v in r['vils']}
  hs=[h for h in r['houses'] if (only is None or V[h['v']]['name'] in only)]
  nh={};pp={};wx={}
  cnt={}
  for h in r['houses']: cnt[h['v']]=cnt.get(h['v'],0)+1
  for h in hs:
    k=b(h['sh']); nh[k]=nh.get(k,0)+1
    v=V[h['v']]; per=(v['pop'] or 0)/cnt[h['v']]; pp[k]=pp.get(k,0)+per
    wx.setdefault(k,[]).append(h['wx'])
  N=sum(nh.values()); P=sum(pp.values())
  cells=[]
  for k in ORD:
    if k in nh: cells.append(f"{nh[k]} ({100*nh[k]/N:.0f} %) · 사람 {100*pp[k]/P:.0f} % · 노출 최대 {max(wx[k]):.3f}")
    else: cells.append('0')
  print(f"| {label} | {N} | "+' | '.join(cells)+' |')
print('| 세계 | 집 | 가림 1 | 0.5 ~ 1 | 0.5 밑 | 반경 밖 |'); print('|---|---|---|---|---|---|')
tab('k1000-houses.json','k1000 (51마을)')
tab('k1000-houses.json','k1000 불 꺼진 여덟',DARK)
tab('d100-houses.json','live-d100b (51마을)')

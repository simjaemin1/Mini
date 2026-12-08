# 날마다 몫(실제 초): 걸음 문 · 그 안 결정 · 생활 층 · 길 · wwPre · move · sep · 나머지 — python3 parts.py <t1902.jsonl> …
import json,sys
for f in sys.argv[1:]:
  for l in open(f):
    o=json.loads(l)
    if not o.get('r'): continue
    T=[0]*13
    for a in o['r'].values():
      for i in range(13): T[i]+=a[i]
    sep=o['other']['sep']; rest=o['cpu']-T[1]-T[11]-T[12]-sep
    print(f"{f.split('/')[-1][:1]} 날 {o['d']}: 존 {o['cpu']:.0f}초 · 걸음 문 {T[1]:.0f}({T[0]/1e6:.1f}M번 · 결정 {T[3]:.0f} · 생활 {T[7]:.0f} · 길 {T[9]:.1f}) · wwPre {T[11]:.0f} · move {T[12]:.0f} · sep {sep:.0f} · 몸 밖 {rest:.0f} · 거름 {o['other']['skip22']/max(1,o['other']['decOne'])*100:.1f} %")

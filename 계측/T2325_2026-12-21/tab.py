# T2322 판 표 — 첫 먹기 · 허기 0 · 「받기를 누르십시오」 멈춤(불에서 멀어 받을 수 없는데 받기 글) · 받으러 가기 글 · 칸 물음 지연(갈래마다 중앙 · 가장 긺 · 수)
# 쓰는 법: python3 tab.py <run.json>
import json,sys,statistics as S
d=json.load(open(sys.argv[1]))
for x in d['guests']:
  if not x or 'ms' not in x: print('##', x); continue
  v=x['vname']; eat=x['ms'].get('먹기')
  z=[g for g in x['gauges'] if g['hunger']<=0]; h0=round(z[0]['sec']/60,1) if z else None
  take=[s for s in x['segs'] if '모닥불 창에서 받기를 누르십시오' in s['guide']]
  go=[s for s in x['segs'] if '불에서 멀어 받을 수 없습니다' in s['guide']]
  tk=sum(s.get('dur',0) for s in take); gl=sum(s.get('dur',0) for s in go)
  mt=max((s.get('dur',0) for s in take), default=0)
  print(f"## {v} 첫먹기 {round(eat/60,1) if eat else None} 허기0 {h0} 받기글 {round(tk/60,1)}분(가장 긴 {round(mt/60,1)}) 받으러가기글 {round(gl/60,1)}분 끝 허기 {x.get('end',{}).get('hunger')} 쓰러짐 {x.get('downs')}")
  L=x.get('lat') or {}
  print('   지연(초) ' + ' · '.join(f"{k} 중앙 {S.median(a)/1000:.1f} 가장긺 {max(a)/1000:.1f} n{len(a)}" for k,a in sorted(L.items()) if a))
allL={}
for x in d['guests']:
  for k,a in ((x or {}).get('lat') or {}).items(): allL.setdefault(k,[]).extend(a)
print('합 지연(초) ' + ' · '.join(f"{k} 중앙 {S.median(a)/1000:.1f} 가장긺 {max(a)/1000:.1f} n{len(a)}" for k,a in sorted(allL.items()) if a))

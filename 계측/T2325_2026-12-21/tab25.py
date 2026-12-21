# T2325 판 표 — 마을마다: 첫 먹기 · 허기 0 · 첫 먹기 앞 「풀 모으기」 칸 분 · 그 가운데 「재료 자리를 찾고 있습니다」(답 기다림) 분 · 갈래 지연(중앙 / 가장 긺 / 수)
# 쓰는 법: python3 tab25.py <판 이름=run.json> …
import json,sys,statistics as S
def row(name, fn):
  d=json.load(open(fn)); out=[]
  for x in d['guests']:
    if not x or 'ms' not in x: out.append((name,'##',str(x)[:80])); continue
    eat=x['ms'].get('먹기'); E=eat if eat else 9e9
    z=[g for g in x['gauges'] if g['hunger']<=0]; h0=round(z[0]['sec']/60,1) if z else None
    reed=sum(s.get('dur',0) for s in x['segs'] if s['item']=='풀 모으기' and s['start']<E)
    wait=sum(s.get('dur',0) for s in x['segs'] if s['item'] in('풀 모으기','잔가지 모으기') and s['start']<E and '재료 자리를 찾고 있습니다' in s['guide'])
    L=x.get('lat') or {}
    f=lambda k: (f"{S.median(L[k])/1000:.1f}/{max(L[k])/1000:.1f}/{len(L[k])}" if L.get(k) else '—')
    out.append((name,x['vname'],round(eat/60,1) if eat else None,h0,round(reed/60,1),round(wait/60,1),f('reed'),f('twig'),f('food'),f('cook'),x.get('end',{}).get('hunger')))
  return out
print('| 판 | 마을 | 첫 먹기 분 | 허기 0 분 | 첫 먹기 앞 풀 칸 분 | 그중 재료 자리 기다림 분 | reed 지연 초(중앙/가장 긺/수) | twig | food | cook | 끝 허기 |')
print('|'+'---|'*11)
for a in sys.argv[1:]:
  n,fn=a.split('=',1)
  for r in row(n,fn): print('| '+' | '.join(str(c) for c in r)+' |')

# 날 줄: python3 days.py <t1879.jsonl> — 날 · 사람 · 굶어 죽음(누계 · 그날) · 빈 마을 · 통나무 0 마을 · 집 칸 · 지은 침상 · 하루 벽시계(초)
import json,sys
prev=None
print('| 날 | 사람 | 굶어 죽음 누계(그날) | 빈 마을 | 통나무 0 마을 | 집 칸 | 지은 침상 |'); print('|---|---|---|---|---|---|---|')
seen=set()
for l in open(sys.argv[1]):
  o=json.loads(l)
  if 'r' not in o or o['d'] in seen: continue
  seen.add(o['d']); R=o['r'].values()
  n=sum(v[0] for v in R); fd=sum(v[2] for v in R); emp=sum(1 for v in R if v[0]==0); w0=sum(1 for v in R if not v[10]>0)
  cells=sum(v[9] or 0 for v in R); beds=sum(v[8] or 0 for v in R)
  print(f"| {o['d']} | {n:,} | {fd}{'' if prev is None else f'({fd-prev})'} | {emp} | {w0}/{len(o['r'])} | {cells} | {beds:,} |"); prev=fd

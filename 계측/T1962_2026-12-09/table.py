# python3 table.py <판 폴더> — 안 끊은 판(u*) ↔ 다시 뜬 판(r*) 원석 줄 견줌: 마을마다 첫 타 재고 · 곳간 넣기(손 kg · 장부)
import json,gzip,sys,os,collections
V=1767329241613.6348   # 다시 뜬 원자 저장 순간(가상 시각)
D=sys.argv[1] if len(sys.argv)>1 else '.'
def L(n): return [json.loads(l) for l in gzip.open(os.path.join(D,n+'.ore.jsonl.gz'),'rt')]
for u,r,why in [('u1','r1','고침 앞'),('u3','r3','오프셋만 고침'),('u4','r4','오프셋 + 장부 고침')]:
  U=[x for x in L(u) if (x[9] if x[0]=='P' else x[-1])>=V]; R=L(r)
  print(f'== {why}: {u} ↔ {r}')
  if len(U[0])>10 or any(x[0]=='P' and len(x)>10 for x in U):
    fp={};fq={}
    for x in U:
      if x[0]=='P' and x[2] not in fp: fp[x[2]]=x
    for x in R:
      if x[0]=='P' and x[2] not in fq: fq[x[2]]=x
    for v in sorted(fp):
      a=fp[v];b=fq.get(v)
      if len(a)>10: print(f'  첫 타 {v} 셀 {a[4]},{a[5]} 재고 {a[10][0]:.4f} ↔ {b[10][0]:.4f}')
  du=[x for x in U if x[0]=='D']; dr=[x for x in R if x[0]=='D']
  for a,b in zip(du,dr): print(f'  곳간 넣기 {a[2]} {a[3]} 손 {a[5]} ↔ {b[5]}' + ('' if a[5]==b[5] else '  ✗'))

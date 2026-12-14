# python3 cmp30.py <A 판 폴더> <B 판 폴더> — pos-days · world-days 날마다 줄 같음 + body 탐침 파일 바이트 같음
import sys,os,json,hashlib
A,B=sys.argv[1:3]
for n in ['pos-days.jsonl','world-days.jsonl']:
  a=open(os.path.join(A,n)).read().splitlines(); b=open(os.path.join(B,n)).read().splitlines()
  diff=[i+1 for i in range(max(len(a),len(b))) if (a[i] if i<len(a) else None)!=(b[i] if i<len(b) else None)]
  print(f"{n}: {len(a)}/{len(b)} 줄 · 다름 {diff[:5]}")
ba=sorted(x for x in os.listdir(A) if x.startswith('body'))
h=lambda p: hashlib.md5(open(p,'rb').read()).hexdigest()
bd=[f for f in ba if not os.path.exists(os.path.join(B,f)) or h(os.path.join(A,f))!=h(os.path.join(B,f))]
print(f"body: {len(ba)-len(bd)}/{len(ba)} 같음 · 다름 {bd[:5]}")
# 몸 탐침 줄별 — 시간 칸(cpu · clk · st.ns*)은 빼고 견줌
import re
def strip(o):
  if isinstance(o,dict): return {k:strip(v) for k,v in o.items() if k not in ('cpu','clk') and not k.startswith('ns')}
  return o
for f in ba:
  xa=[strip(json.loads(l)) for l in open(os.path.join(A,f))]; xb=[strip(json.loads(l)) for l in open(os.path.join(B,f))]
  dd=[i for i in range(max(len(xa),len(xb))) if (xa[i] if i<len(xa) else None)!=(xb[i] if i<len(xb) else None)]
  print(f"{f} 시간 칸 뺌: {len(xa)-len(dd)}/{len(xa)} 같음 · 다름 줄 {dd[:5]}")

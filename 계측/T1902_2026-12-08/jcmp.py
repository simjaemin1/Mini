# 덧 팔(T1545) ↔ T1879 판: 날마다 통나무 0 마을 % · gated % · 사람 · 첫 갈린 날 — python3 jcmp.py <long.jsonl> <j.t1879.jsonl>
import json,sys
def load(f):
  out={}
  for l in open(f):
    o=json.loads(l)
    if 'r' in o and 'd' in o and o['d'] not in out: out[o['d']]=o['r']
  return out
L=load(sys.argv[1]); J=load(sys.argv[2])
first=None
def st(r): n=len(r); return sum(v[0] for v in r.values()), 100*sum(1 for v in r.values() if not (v[10]>0))/n, 100*sum(1 for v in r.values() if v[13])/n, sum(v[9] or 0 for v in r.values())
for d in sorted(J):
  if first is None and J[d]!=L.get(d): first=d
  a=st(L[d]) if d in L else None; b=st(J[d])
  print(d, 'T1879', a and f"사람 {a[0]} 통나무0 {a[1]:.1f}% gated {a[2]:.1f}% 집칸 {a[3]}", '| 덧', f"사람 {b[0]} 통나무0 {b[1]:.1f}% gated {b[2]:.1f}% 집칸 {b[3]}")
print('첫 갈린 날', first)

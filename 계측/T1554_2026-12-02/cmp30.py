#!/usr/bin/env python3
# 30날 날 지문 견줌 — 끔 판 ↔ 켬 판(같은 커밋 트리): pos-days.jsonl · world-days.jsonl(날 행 글자 같음) · body/ 파일(바이트 같음)
import json, os, sys, hashlib
a, b = sys.argv[1], sys.argv[2]
def load(f):
    out = {}
    if not os.path.exists(f): return out
    for i, ln in enumerate(open(f)):
        ln = ln.strip()
        if not ln: continue
        try: k = json.loads(ln).get('day', i)
        except Exception: k = i
        out[k] = ln
    return out
for fn in ('pos-days.jsonl', 'world-days.jsonl'):
    A, B = load(os.path.join(a, fn)), load(os.path.join(b, fn))
    days = sorted(set(A) & set(B), key=lambda x: (not isinstance(x, int), x))
    diff = [d for d in days if A[d] != B[d]]
    print(f'{fn}: {len(days) - len(diff)}/{len(days)} 같음 · 다름 {diff[:8]} · 한쪽에만 {len(set(A) ^ set(B))}')
def sha(p): return hashlib.sha1(open(p, 'rb').read()).hexdigest()
def bodies(d):
    o = {}
    for f in sorted(os.listdir(d)):
        p = os.path.join(d, f)
        if f.startswith('body') and os.path.isfile(p): o[f] = p
        elif f.startswith('body') and os.path.isdir(p):
            for g in sorted(os.listdir(p)): o[f + '/' + g] = os.path.join(p, g)
    return o
# body 줄은 시계 칸(cpu · clk · st.ns* — 판마다 다른 시간)을 빼고 견준다
def norm(f):
    o = []
    for ln in open(f):
        ln = ln.strip()
        if not ln: continue
        try:
            d = json.loads(ln)
            for k in ('cpu', 'clk', 'wall'): d.pop(k, None)
            if isinstance(d.get('st'), dict):
                for k in [k for k in d['st'] if k.startswith('ns')]: d['st'].pop(k)
            o.append(json.dumps(d, sort_keys=True))
        except Exception: o.append(ln)
    return hashlib.sha1('\n'.join(o).encode()).hexdigest()
ba, bb = bodies(a), bodies(b)
com = [f for f in ba if f in bb]
dif = [f for f in com if norm(ba[f]) != norm(bb[f])]
print(f'body(시계 칸 뺌): {len(com) - len(dif)}/{len(com)} 같음 · 다름 {dif[:8]} · 한쪽에만 {len(set(ba) ^ set(bb))}')

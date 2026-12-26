#!/usr/bin/env python3
# T2412 — fastvil.js 앞 · 뒤 json 을 맞댄다.  cmp.py 앞.json 뒤.json
import json,sys
from statistics import median
A,B=[json.load(open(f)) for f in sys.argv[1:3]]; k=lambda r:(r['v'],r['at'],r['k']); b={k(r):r for r in B}
P=[(r,b[k(r)]) for r in A if r['min'] is not None and b[k(r)]['min'] is not None]
S=[(x,y) for x,y in P if x['min']>y['min']+.02]; W=[(x,y) for x,y in P if y['min']>x['min']+.02]
print(f"답이 있는 물음 {len(P)}(답 없음 앞 {sum(r['min'] is None for r in A)} · 뒤 {sum(r['min'] is None for r in B)}) · 더 느린 광맥을 답하던 물음 {len(S)} → {len(W)} · 광맥 물음(vein)과 광석 물음(ores)의 걸음이 다른 것 뒤 {sum(r['vsteps'] is not None and abs(r['vsteps']-r['steps'])>1 for r in B if r['steps'])}")
big=[(x,y) for x,y in S if x['min']>y['min']*1.5+5]; print(f"그 가운데 1.5배 + 5분 넘게 느리던 것 {len(big)}")
for n,X in (('앞',A),('뒤',B)):
    q=[r for r in X if r['min'] is not None and r['best'] is not None]; print(f"{n}: 155걸음 안 온 칸 가운데 가장 빠른 것보다 1.5배 + 5분 넘게 느린 답 {sum(r['min']>r['best']*1.5+5 for r in q)}/{len(q)}")
    o={(r['v'],r['at']):r for r in X}.values()
    for m,L,s,t in (('광석 물음',o,'osl','oms'),('광맥 물음',X,'sl','ms')): print(f"  {m} 조각 중앙 {median(r[s] for r in L):.0f} · 합 {sum(r[s] for r in L)} · 최대 {max(r[s] for r in L)} | ms 중앙 {median(r[t] for r in L):.0f} · 합 {sum(r[t] for r in L):.0f} · 최대 {max(r[t] for r in L):.0f}")
    print(f"  가장 긴 조각 ms 중앙 {median(r['top'] for r in X):.1f} · 최대 {max(r['top'] for r in X):.1f}")
print('| 마을 | 자리 | 광석 | 앞: 걸음 · 하나 분 · 모두 분 | 뒤 |\n| --- | --- | --- | --- | --- |')
for x,y in sorted(S,key=lambda p:p[1]['min']-p[0]['min']): print(f"| {x['v']} | {x['at']} | {x['k']} | {x['steps']} · {x['one']} · {x['min']} | {y['steps']} · {y['one']} · {y['min']} |")

#!/usr/bin/env python3
# T2423 — allvein.js 앞 · 뒤 json 을 맞댄다.  cmp23.py 앞.json 뒤.json [--rows]
import json,sys
from statistics import median
A,B=[json.load(open(f)) for f in sys.argv[1:3]]; K=lambda r:(r['v'],r['at'],r['k']); b={K(r):r for r in B}
slow=lambda r:r['min'] is not None and r['best'] is not None and r['min']>r['best']*1.5+5
for n,X in (('앞',A),('뒤',B)):
    q=[r for r in X if r['min'] is not None and r['best'] is not None]; print(f"{n}: 물음 {len(X)} · 답 없음 {sum(r['min'] is None for r in X)} · 견줄 답 {len(q)} · 1.5배+5분 넘게 느림 {sum(map(slow,q))} · 조금이라도(0.05분) 느림 {sum(r['min']>r['best']+.05 for r in q)} · 두 물음 걸음 어긋남 {sum(r['vsteps'] is not None and bool(r['steps']) and abs(r['vsteps']-r['steps'])>1 for r in X)}")
    o=list({(r['v'],r['at']):r for r in X}.values())
    for m,L,s,t in (('광석 물음',o,'osl','oms'),('광맥 물음',X,'sl','ms')): print(f"  {m} {len(L)}: 조각 중앙 {median(r[s] for r in L):.0f} · 합 {sum(r[s] for r in L)} · 최대 {max(r[s] for r in L)} | ms 중앙 {median(r[t] for r in L):.0f} · 합 {sum(r[t] for r in L):.0f} · 최대 {max(r[t] for r in L):.0f} | 조각 하나 평균 {sum(r[t] for r in L)/sum(r[s] for r in L):.2f} ms")
    T=sorted(r['top'] for r in X); print(f"  가장 긴 조각 ms 중앙 {median(T):.1f} · p95 {T[int(len(T)*.95)]:.1f} · 최대 {T[-1]:.1f}")
S=[r for r in A if slow(r)]; same=[r for r in S if r['same']]; oth=[r for r in S if not r['same']]
print(f"느린 답 갈래(앞): 같은 광맥 안의 더 진한 칸 {len(same)} · 딴 광맥 {len(oth)} — 딴 광맥 가운데 답한 칸의 길이 곧은 줄의 1.5배 넘게 돌아감 {sum(r['air'] is not None and r['steps']>1.5*max(1,r['air'])+5 for r in oth)}")
P=[(r,b[K(r)]) for r in A if r['min'] is not None and b[K(r)]['min'] is not None]; D=sorted(y['min']-x['min'] for x,y in P if abs(y['min']-x['min'])>.02)
print(f"답이 바뀐 물음 {len(D)}/{len(P)} · 느려진 것 {sum(d>0 for d in D)}")
for lo,hi in ((0.02,1),(1,5),(5,20),(20,60),(60,1e9)): print(f"  {lo} ~ {hi if hi<1e9 else '∞'}분 빨라짐: {sum(lo<-d<=hi for d in D)}")
if D: print(f"  중앙 {-median(D):.1f}분 · 걸음 중앙 {median(x['steps'] for x,y in P if abs(y['min']-x['min'])>.02):.0f} → {median(y['steps'] for x,y in P if abs(y['min']-x['min'])>.02):.0f}")
print(f"답 있음이 바뀐 물음 {sum((r['min'] is None)!=(b[K(r)]['min'] is None) for r in A)}")
if '--rows' in sys.argv:
    for x,y in sorted(P,key=lambda p:p[1]['min']-p[0]['min']): print(f"| {x['v']} | {x['at']} | {x['k']} | {x['steps']} · {x['one']} · {x['min']} | {y['steps']} · {y['one']} · {y['min']} |")

#!/usr/bin/env python3
# T1649 할 일 4 — 끔 ↔ 켬 판 표: 끝 인구 · 굶어 죽음 · 빈 마을(T17_JSON) · 캐러밴이 실은 품목 구성 · 교역량 · 값표가 하루에 두 배 넘게 뛴 품목-날(probe 원자료 0~199날).
#   python3 mk_pan.py off.json off_raw.json on.json on_raw.json
import json, sys
from collections import defaultdict
a = sys.argv[1:]
def one(t17, raw):
    J = json.load(open(t17)); R = json.load(open(raw)); C = {c: i for i, c in enumerate(R['cols'])}
    car = R['cargo']; tot = sum(car.values()) or 1
    by = defaultdict(dict)
    for row in R['rows']:
        if 'it' in row:
            for r, x in row['it'].items(): by[(row['v'], r)][row['d']] = x[C['price']]
    j = defaultdict(lambda: [0, 0]); food = {'food', 'wheat', 'rice', 'barley', 'fish', 'meat', 'fruit', 'vegetable', 'mushroom'}
    capd = defaultdict(lambda: [0, 0])
    for row in R['rows']:
        if 'it' in row:
            for r, x in row['it'].items():
                capd[r][1] += 1; capd[r][0] += x[C['price']] >= x[C['base']] * x[C['maxAdj']] * 0.999 or (r not in ('tool',) and x[C['sEff']] <= 0.1001)
    for (v, r), m in by.items():
        for d, p in m.items():
            if d + 1 in m and p > 0 and m[d + 1] > 0: j[r][1] += 1; j[r][0] += max(p, m[d + 1]) / min(p, m[d + 1]) > 2
    return J, car, tot, j, capd, R['cargoN']
O = one(a[0], a[1]); N = one(a[2], a[3])
print('| | 끔 | 켬 |'); print('|---|---:|---:|')
for k, f in [('끝 인구(base.pop)', lambda J: J['base']['pop']), ('굶어 죽음(fdDeadTot)', lambda J: J['fdDeadTot']), ('빈 마을(villages − live)', lambda J: J['villages'] - J['live'])]:
    print('| %s | %s | %s |' % (k, f(O[0]), f(N[0])))
print('| 캐러밴 출발 짐 수 | %d | %d |' % (O[5], N[5]))
print('| 캐러밴 실은 양 합 | %.0f | %.0f |' % (O[2], N[2]))
for r in ['fish', 'meat', 'food', 'wheat', 'rice', 'barley', 'wood', 'stone', 'salt']:
    print('| 실은 양 몫 %s | %.1f %% | %.1f %% |' % (r, 100 * O[1].get(r, 0) / O[2], 100 * N[1].get(r, 0) / N[2]))
print('\n하루에 두 배 넘게 뛴 품목-날(마을-날 쌍 · 0~199날) · 상한 · 바닥(sEff ≤ 0.1) 닿은 품목-날\n')
print('| 품목 | 뜀 끔 | 뜀 켬 | 상한·바닥 끔 | 상한·바닥 켬 |'); print('|---|---:|---:|---:|---:|')
T = [0, 0, 0, 0]
for r in sorted(set(O[3]) | set(N[3])):
    a1, b1 = O[3][r], N[3][r]; c1, d1 = O[4][r], N[4][r]
    print('| %s | %d / %d | %d / %d | %d | %d |' % (r, a1[0], a1[1], b1[0], b1[1], c1[0], d1[0]))
    T[0] += a1[0]; T[1] += b1[0]; T[2] += c1[0]; T[3] += d1[0]
print('| 합 | %d | %d | %d | %d |' % tuple(T))

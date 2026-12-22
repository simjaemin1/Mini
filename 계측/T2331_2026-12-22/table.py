#!/usr/bin/env python3
# T2331 표 — python3 table.py <판.json …> : 한 번 50 ms 를 넘거나 0.1초마다 합쳐 30 ms 를 넘는 함수(자리 · 몸마다 가장 큰 값)
import json, sys
big = {}
for f in sys.argv[1:]:
    R = json.load(open(f)); day = R['day']
    for r in R['rows']:
        if 'fn' not in r: continue
        for src, d in (('fn', r['fn']), ('tm', r['tm'])):
            for k, v in d.items():
                if v['max'] > 50 or v['per100'] > 30:
                    b = big.setdefault((src, k), {'max': (0,), 'per': (0,), 'n50': 0, 'at': v.get('at', '')}); b['n50'] += v['max'] > 50
                    w = f"{day}일 {r['site']} · {r['ph']}"
                    if v['max'] > b['max'][0]: b['max'] = (v['max'], w, v['n'], v.get('self'))
                    if v['per100'] > b['per'][0]: b['per'] = (v['per100'], w)
print('| 함수 | 한 번 최대 ms(자리 · 부른 수 · 그 판 제 몫 합) | 0.1초마다 합 최대 ms | 50 넘은 칸 수 |\n|---|---|---|---|')
for (s, k), b in sorted(big.items(), key=lambda x: -x[1]['max'][0]): print(f"| {k[:50]} {b['at']} | {b['max']} | {b['per']} | {b['n50']} |")
print('\n찾기 하나씩(cold · warm · memo)')
for f in sys.argv[1:]:
    R = json.load(open(f))
    for r in R['rows']:
        if 'direct' in r: print(R['day'], r['site'], f"자연물 {r['direct']['res']}", {k: (v['cold'], v['warm'], v['memo']) for k, v in r['direct']['F'].items() if any(isinstance(x, str) or x > 3 for x in v.values())})

#!/usr/bin/env python3
# T2397 — 움집 뒤 상자까지 걸음표: python3 steps.py <run.json | part-….json>
import json, sys
D = json.load(open(sys.argv[1]))
for g in D.get('guests', [D]):
    L = g.get('brLog') or []
    print('##', g['vname'], '움집', g['ms'].get('움집'), '초')
    for a, b in zip(L, L[1:]):
        bag = a[2] if len(a) > 2 and isinstance(a[2], dict) else {}
        kg = a[3] if len(a) > 3 else ''
        print(f"{a[1]}\t{round((b[0]-a[0])/1000)}초\t짐 {kg} kg\t나무 {bag.get('wood',0)} 돌 {bag.get('stone',0)} 판자 {bag.get('plank',0)}")
    if L: print('합', round(L[-1][0] / 1000), '초 ·', L[-1][1])
    for p in g.get('place') or []: print('놓기', '움집 안' if p[1].get('inside') else '집터', p[4][-1] if p[4] else '')
    if g.get('put'): print('넣기', {k: ('들어감' if v['left'] < v['had'] else (v['n'] or ['?'])[0]) for k, v in g['put']['res'].items()})

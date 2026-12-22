#!/usr/bin/env python3
# T2338 표 — python3 table.py <앞.json> <뒤.json> [<앞> <뒤> …] : 자리마다 프레임 ms · 물 그림 ms · 몫 · 낱값(앞 → 뒤)
import json, sys
A = sys.argv[1:]
print('| 날 · 자리 | 프레임 ms | 물 그림 ms | 물 그림 몫 % | 셰이더+옮기기 | 물가 단면 | 무늬 굽기 첫 번 합 · 최대 | 무늬 굽기 한 번(따뜻) | 도착 때 무늬 굽기 최대 |\n|---|---|---|---|---|---|---|---|---|')
for i in range(0, len(A), 2):
    a, b = json.load(open(A[i])), json.load(open(A[i + 1]))
    for x, y in zip(a['rows'], b['rows']):
        m = lambda r, k: sum(f[k] for f in r['fr']) / len(r['fr'])
        w = lambda f, d=1: f"{f(x):.{d}f} → {f(y):.{d}f}"
        p = lambda k: (lambda r: r['parts'][k])
        print(f"| {a['day']} · {x['site']} | {w(lambda r: m(r, 'mean'))} | {w(lambda r: m(r, 'water'))} | {w(lambda r: m(r, 'share'), 0)} | {w(p('all'))} | {w(p('prism'), 2)} | {w(lambda r: r['parts']['bake']['sum'], 0)} · {w(lambda r: r['parts']['bake']['max'], 0)} | {w(p('bakeWarm'))} | {w(lambda r: r['arr']['buildMax'], 0)} |")

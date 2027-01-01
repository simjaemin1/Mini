#!/usr/bin/env python3
# [T2495] 60분 판 한 손님 — 이정표(분) · 마감 뒤/집 뒤 칸 차례 · 이웃 길마다 [나선 때 · 어디 · 무엇] : python3 line.py <판 폴더> <마을> [몇 초부터]
import json, sys
d, v = sys.argv[1:3]; t0 = int(sys.argv[3]) if len(sys.argv) > 3 else 0; p = json.load(open(f'{d}/part-{v}.json'))
print(v, {k: round(x / 60, 1) for k, x in p['ms'].items()})
last = None
for t in p['tr']:
    k = (t[3].get('name'), t[3].get('item'), bool(t[3].get('back')))
    if k != last: print('  길', round(t[0] / 60, 1), k[0], k[1], t[3].get('n'), '돌아옴' if k[2] else '감'); last = k
last = None
for s in p['segs']:
    if s['start'] >= t0 and s['item'] != last: print(f"  {s['start'] / 60:.1f} {s['item']} | {s['guide'][:110]}"); last = s['item']
for t, n in p['notices']:
    if '바쳤습니다' in n: print('  냄', round(t / 60, 1), n[:90])

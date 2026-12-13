#!/usr/bin/env python3
# (T2197) wild97 켬 결과 → 51 마을 걸음 표. 쓰는 법: python3 tab97w.py <wild-on.json>
import json, sys, statistics as S
d = json.load(open(sys.argv[1])); R = d['rows']
KO = {'mushroom_patch': '버섯밭', 'greens_patch': '나물밭', 'beehive': '벌통', 'wild_vine': '머루', 'berry_bush': '열매 덤불', 'herb': '약초 풀'}
print(f"켬 = {d['on']} · 채집 종(forageKinds) = {', '.join(d['forageKinds'])} · 훑은 청크 {d['chunks']} · 그 안 개체 " + ' · '.join(f"{KO[k]} {v:,}" for k, v in d['tot'].items()) + '\n')
print('| 종 | 가장 가까운 걸음 가운데 · 10 % · 90 % | 60 걸음 안 마을 | 256 걸음 안 마을 | 채집 원판(30 칸) 안 개체 가운데 · 합 | 60 걸음 안 개체 합 |')
print('|---|---|---|---|---|---|')
def q(xs, p): xs = sorted(xs); return xs[min(len(xs) - 1, int(p * len(xs)))]
for k in ['mushroom_patch', 'greens_patch', 'beehive', 'berry_bush']:
    ds = [r['d'][k] for r in R if r['d'][k] is not None]; big = 10**9
    al = [r['d'][k] if r['d'][k] is not None else big for r in R]
    print(f"| {KO[k]} | {S.median(al) if S.median(al) < big else '없음'} · {q(al,.1)} · {q(al,.9) if q(al,.9) < big else '256 밖'} | {sum(1 for x in ds if x <= 60)}/51 | {len(ds)}/51 | {S.median([r['n30'][k] for r in R]):g} · {sum(r['n30'][k] for r in R):,} | {sum(r['n60'][k] for r in R):,} |")
any3 = sum(1 for r in R if any((r['d'][k] is not None and r['d'][k] <= 60) for k in ['mushroom_patch', 'greens_patch', 'beehive']))
mg = sum(1 for r in R if any((r['d'][k] is not None and r['d'][k] <= 60) for k in ['mushroom_patch', 'greens_patch']))
print(f"\n- 버섯밭이나 나물밭이 60 걸음 안 = **{mg}/51** · 셋 가운데 하나라도 60 걸음 안 = {any3}/51\n")
print('| 마을 | 버섯밭 | 나물밭 | 벌통 | 덤불 | 원판 안 버섯 · 나물 · 벌통 |'); print('|---|---|---|---|---|---|')
for r in sorted(R, key=lambda r: r['name']):
    f = lambda k: '—' if r['d'][k] is None else str(r['d'][k])
    print(f"| {r['name']} | {f('mushroom_patch')} | {f('greens_patch')} | {f('beehive')} | {f('berry_bush')} | {r['n30']['mushroom_patch']} · {r['n30']['greens_patch']} · {r['n30']['beehive']} |")

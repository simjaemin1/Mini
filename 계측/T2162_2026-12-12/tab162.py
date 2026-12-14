#!/usr/bin/env python3
# T2162 표: python3 tab162.py <훅 json> <시드 이름>  → 표 ㉮ ㉯ ㉰ (마크다운) + 요약 json(stdout 끝 줄 @@)
import json, sys, statistics as st
from collections import Counter, defaultdict
R = json.load(open(sys.argv[1])); tag = sys.argv[2]
FOOD = {'food', 'fish', 'meat', 'cooked_food', 'meat_game', 'wheat', 'rice', 'barley', 'fruit', 'vegetable', 'mushroom', 'chestnut', 'walnut', 'acorn', 'seaweed', 'grape', 'salmon', 'shrimp', 'crab', 'oyster', 'mulberry_fruit'}
FOOD_ = lambda r: r in FOOD or (r or '').startswith(('dried_', 'pickled_', 'smoked_'))   # 곳간 식량 환산(totalFoodEquivalent)에 드는 칸
D = {int(k): v for k, v in R['days'].items()}; days = sorted(D)
fd = lambda d, v: (D.get(d, {}).get(v) or [0, None, None])[1]
pr = lambda d, v: (D.get(d, {}).get(v) or [0, None, None])[2]
tot = sum(1 for d in days for v in D[d].values() if v[1] is not None)
u5 = sum(1 for d in days for v in D[d].values() if v[1] is not None and v[1] < 5)
# 에피소드
eps = []
for vn in sorted({n for d in days for n in D[d]}):
    cur = None
    for d in days:
        x = fd(d, vn)
        if x is not None and x < 5:
            if cur and cur['b'] == d - 1: cur['b'] = d; cur['min'] = min(cur['min'], x)
            else:
                cur = {'v': vn, 'a': d, 'b': d, 'min': x}; eps.append(cur)
it = defaultdict(list); stops = defaultdict(list)
for r in R['it']:
    if r[2] == 'stop': stops[(r[0], r[1])].append(r[3])
    else: it[(r[0], r[1])].append(r)
gos = defaultdict(list)
for r in R['go']: gos[(r[0], r[1])].append(r)
arr = defaultdict(list)
for r in R['arr']: arr[(r[0], r[1])].append(r)
leg = {(r[0], r[1], r[2]): r for r in R['leg']}
near = {int(k): v for k, v in R['near'].items()}
why_all = Counter(); rows_a = []; rows_b = []; ratios = []; own_go = 0; own_poorer = 0; nb_go_total = 0; nb_go_poor = 0
for e in eps:
    v = e['v']; rng = range(e['a'], e['b'] + 1)
    sell = Counter(); nocand = 0; dests = []; got = Counter()
    for d in rng:
        for r in it.get((d, v), []):
            for res in r[7]: sell[res] += 1
        nocand += stops.get((d, v), []).count('nocand')
        for g in gos.get((d, v), []):
            dests.append((g[2], g[3], fd(d, g[2]))); own_go += 1
            if fd(d, g[2]) is not None and fd(d, g[2]) < fd(d, v): own_poorer += 1
    for d in range(e['a'], e['b'] + 40):   # 이 마디에 떠난 원정이 되사 온 것(닿은 날 기준 · 넉넉히 40날)
        for a_ in arr.get((d, v), []):
            if FOOD_(a_[5]) and e['a'] <= d: got[a_[5]] += a_[6]
    # 이웃
    nbs = {}
    why = Counter(); cand_n = 0; went = 0; went_food = 0.0; nb_go = 0; profs = []; ranks = []
    for d in rng:
        for row in (near.get(d, {}).get(v) or []):
            a = row[0]; nbs[a] = 1
            gl = gos.get((d, a), []); nb_go += len(gl)
            mine = [g for g in gl if g[2] == v]
            L = leg.get((d, a, v))
            if mine:
                why['간다'] += 1; went += len(mine); went_food += sum(g[4] for g in mine if FOOD_(g[3])); continue
            if row[3] == 0: why['길(near20 밖)'] += 1; continue
            if row[4] == 0: why['길(infoRange 밖)'] += 1; continue
            if row[5] == 1: why['막힘(원한 · 고립)'] += 1; continue
            if not it.get((d, a)):
                s = stops.get((d, a), [])
                why['일손(떠날 사람 없음 · ' + (s[0] if s else 'spareCap') + ')'] += 1; continue
            if L is None:
                s = stops.get((d, a), [])
                why['다리 0(' + (','.join(sorted(set(s))) or '후보 0') + ')'] += 1; continue
            cand_n += 1; profs.append(L[5] if L[5] is not None else 0)
            better = sorted({g[5] for g in gl}, reverse=True)
            ranks.append(1 + sum(1 for p in better if L[5] is not None and p > L[5]))
            if L[4] == 0:
                why['이익 밑(다리 이익 ≤ 0)'] += 1
            elif gl:
                why['다른 곳 이익 더 큼'] += 1
            else:
                s = stops.get((d, a), [])
                why['멈춤(' + (','.join(sorted(set(s))) or '?') + ')'] += 1
        rp = [pr(d, a) for a in nbs if pr(d, a)]
        if pr(d, v) and rp: ratios.append(pr(d, v) / st.median(rp))
    why_all.update(why)
    rows_a.append([v, e['a'], e['b'], e['b'] - e['a'] + 1, round(e['min'], 2), ', '.join(f'{k}' for k, _ in sell.most_common(6)) + (f' · 후보 0 {nocand}번' if nocand else ''), '; '.join(f'{b}({r} · {x:.0f}날치)' if x is not None else f'{b}({r})' for b, r, x in dests[:6]) + (f' …+{len(dests)-6}' if len(dests) > 6 else ''), ', '.join(f'{k} {q:.1f}' for k, q in got.items()) or '0'])
    nb_go_total += nb_go; nb_go_poor += went
    rows_b.append([v, e['a'], len(nbs), nb_go, cand_n, (f'{st.median(ranks):.0f}' if ranks else '-'), (f'{st.median(profs):.1f}' if profs else '-'), ' · '.join(f'{k} {n}' for k, n in why.most_common(4)), went, round(went_food, 1)])
print(f'## 시드 {tag}\n\n마을-날 {tot} · 5날치 밑 {u5} ({100*u5/max(1,tot):.2f} %) · 마디 {len(eps)}\n')
print('### ㉮ 가난한 마을 마디\n\n| 마을 | 날 | 끝 | 길이 | 가장 낮은 날치 | 팔 수 있던 것(후보 앞자리 · 날 수 많은 차례) | 제 원정이 간 곳(품목 · 그곳 날치) | 되사 온 먹을 것 |\n|---|---|---|---|---|---|---|---|')
for r in rows_a: print('| ' + ' | '.join(map(str, r)) + ' |')
print('\n### ㉯ 하루 길 안 30날치 넘는 이웃(마을-날 쌍)\n\n| 마을 | 날 | 이웃 수 | 이웃이 낸 원정 | 가난한 마을이 다리로 있던 쌍-날 | 차례(가운데 · 떠난 원정 이익 견줌) | 다리 최고 이익(가운데) | 떨어진 까닭(많은 차례) | 실제로 간 수 | 실은 먹을 것 |\n|---|---|---|---|---|---|---|---|---|---|')
for r in rows_b: print('| ' + ' | '.join(map(str, r)) + ' |')
print('\n까닭 합: ' + ' · '.join(f'{k} {n}' for k, n in why_all.most_common()))
print(f'\n### ㉰ 값\n\n마디 날마다 가난한 마을 food 값 ÷ 이웃 food 값 가운데 = {st.median(ratios):.2f} (n {len(ratios)})' if ratios else '\n### ㉰ 값\n\n표본 0')
summ = {'tag': tag, 'tot': tot, 'u5': u5, 'pct': round(100*u5/max(1,tot), 2), 'eps': len(eps), 'why': dict(why_all), 'ownGo': own_go, 'ownPoorer': own_poorer, 'nbGo': nb_go_total, 'nbGoPoor': nb_go_poor, 'ratio': round(st.median(ratios), 2) if ratios else None, 'patched': R['patched']}
print('@@' + json.dumps(summ, ensure_ascii=False))

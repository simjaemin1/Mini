# T1777 ② 칸 맞춤 표 — 철 × 직업 무리: 칸 ÷ 실제 거둠(합 ÷ 합 · 마을-날) · T1765_PARTS 관측 칸(그날 `_capOf(지금 배정)` 의 항 — margx 판이면 채운 칸)
#   python3 fit.py <이름>=<obs.json> …
#   밭 = pFarm ↔ aGrain + aGrainBy · 물고기 = pFish ↔ aFish + aSea · 사냥 = pHunt ↔ aMeat · 채집 = pFor × pShare ↔ aForage + aAcorn · 합 = 넷 ↔ 실제 넷 + 가공(aOther)
import json, sys, collections as C
SEA = lambda d: ['봄', '여름', '가을', '겨울'][min(3, int((d % 365) / 91.25))]
G = [('밭', ['pFarm'], ['aGrain', 'aGrainBy']), ('물고기', ['pFish'], ['aFish', 'aSea']), ('사냥', ['pHunt'], ['aMeat']), ('채집', ['pForS'], ['aForage', 'aAcorn'])]
print('| 판 | 철 | ' + ' | '.join(g[0] for g in G) + ' | 합(가공 포함 실제) |'); print('|---|---|' + '---|' * (len(G) + 1))
for a in sys.argv[1:]:
    name, f = a.split('=', 1); J = json.load(open(f)); c = {x: i for i, x in enumerate(J['cols'])}
    g = lambda r, k: (r[c[k]] or 0) if k in c and c[k] < len(r) and r[c[k]] is not None else 0
    S = C.defaultdict(lambda: C.defaultdict(float))
    for r in J['rows']:
        se = SEA(r[c['d']]); r2 = {'pForS': g(r, 'pFor') * g(r, 'pShare')}
        for gn, cs, acts in G:
            S[se][gn + 'c'] += sum(r2.get(k, g(r, k)) for k in cs); S[se][gn + 'a'] += sum(g(r, k) for k in acts)
        S[se]['tc'] += g(r, 'pFarm') + g(r, 'pFish') + g(r, 'pHunt') + r2['pForS']
        S[se]['ta'] += sum(g(r, k) for k in ('aGrain', 'aGrainBy', 'aFish', 'aSea', 'aMeat', 'aForage', 'aAcorn', 'aOther'))
    for se in ('봄', '여름', '가을', '겨울'):
        x = S[se]; f2 = lambda c_, a_: f'{c_ / a_:.2f}' if a_ > 0 else '—'
        print(f'| {name} | {se} | ' + ' | '.join(f2(x[gn + "c"], x[gn + "a"]) for gn, _, _ in G) + f' | {f2(x["tc"], x["ta"])} |')

# T1753 끊는 규칙(날 365 사람 < 바탕의 절반) — 판의 날 줄: 세계 합 15날마다 + 마을 셋(날 90 사람 가장 적은 · 가운데 · 가장 많은) 15날마다
#   사람 · K 세 칸(쓴 값) · 직업 수 · 출생 · 줄어듦(죽음 + 떠남 = 앞 사람 + 출생 − 뒤 사람)
import json, sys, collections as C, statistics as st
J = json.load(open(sys.argv[1])); name = sys.argv[2]; c = {x: i for i, x in enumerate(J['cols'])}
g = lambda r, k: (r[c[k]] if c[k] < len(r) else 0) or 0
byD = C.defaultdict(list); byV = C.defaultdict(dict)
for r in J['rows']:
    if r[c['d']] <= 365: byD[r[c['d']]].append(r); byV[r[c['vi']]][r[c['d']]] = r
out = [f'### {name} — 세계 합(마을 51)\n', '| 날 | 사람 | 15날 출생 | 15날 줄어듦 | K 합 | 자리 · 생산 · 땔감 K 합(쓴 값) | 농 · 어 · 렵 · 채집 · 나무꾼 | 묶은 K 칸 마을 수 자리 · 생산 · 땔감 |', '|---|---|---|---|---|---|---|---|']
def agg(rows):
    s = lambda k: sum(g(r, k) for r in rows)
    bind = C.Counter('자리' if g(r, 'slot') <= min(g(r, 'prod'), g(r, 'fuel')) else '생산' if g(r, 'prod') <= g(r, 'fuel') else '땔감' for r in rows)
    return s('N1'), s('K'), s('slot'), s('prod'), s('fuel'), [s(k) for k in ('jFarm', 'jFish', 'jHunt', 'jForage', 'jLumb')], bind
for d in [1] + list(range(15, 366, 15)):
    rows = byD[d]; w = [r for dd in range(max(1, d - 14), d + 1) for r in byD[dd]]
    N, K, sl, pr, fu, J5, bd = agg(rows)
    born = sum(g(r, 'born') for r in w); lost = sum(g(r, 'N0') + g(r, 'born') - g(r, 'N1') for r in w)
    out.append(f"| {d} | {N:,} | {born} | {lost} | {K:,.0f} | {sl:,.0f} · {pr:,.0f} · {fu:,.0f} | {' · '.join(str(x) for x in J5)} | {bd['자리']} · {bd['생산']} · {bd['땔감']} |")
v90 = sorted(byV, key=lambda v: g(byV[v].get(90, [0] * 99), 'N1'))
for vi in (v90[0], v90[len(v90) // 2], v90[-1]):
    out += [f"\n### {name} — {J['vill'][vi]}\n", '| 날 | 사람 | 15날 출생 | 15날 줄어듦 | 쓴 K | 자리 · 생산 · 땔감 K | 농 · 어 · 렵 · 채집 · 나무꾼 |', '|---|---|---|---|---|---|---|']
    for d in [1] + list(range(15, 366, 15)):
        r = byV[vi].get(d)
        if not r: continue
        w = [byV[vi][dd] for dd in range(max(1, d - 14), d + 1) if dd in byV[vi]]
        out.append(f"| {d} | {g(r, 'N1')} | {sum(g(x, 'born') for x in w)} | {sum(g(x, 'N0') + g(x, 'born') - g(x, 'N1') for x in w)} | {g(r, 'K'):.1f} | {g(r, 'slot'):.1f} · {g(r, 'prod'):.1f} · {g(r, 'fuel'):.1f} | {' · '.join(str(g(r, k)) for k in ('jFarm', 'jFish', 'jHunt', 'jForage', 'jLumb'))} |")
print('\n'.join(out))

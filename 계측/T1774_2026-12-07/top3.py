# T1774 가장 굶은 세 마을 날 줄(굶기 90날 앞 ~ 굶기 + 20 · 10날마다) — 사람 · 쓴 K · a × 일꾼(hAct) · 식량 칸 지금 일꾼(hCell) · 새 사람 몫(K − 사람 자리에서) · 실제 흐름 ÷ 사람
#   python3 top3.py <이름>=<obs.json> …
import json, sys, collections as C
for a in sys.argv[1:]:
    name, f = a.split('=', 1); J = json.load(open(f)); c = {x: i for i, x in enumerate(J['cols'])}
    g = lambda r, k: r[c[k]] if k in c and c[k] < len(r) else None
    D = C.Counter(x[1] for x in J['deaths'] if x[0] <= 365)
    vn = J['vill']; nm = lambda i: vn[i]['name'] if isinstance(vn[i], dict) else vn[i]
    print(f'\n## {name} — 해 1 굶어 죽음 {sum(D.values())} · 가장 많은 셋\n')
    top = D.most_common(3)
    for key, n in top:
        vi = key if isinstance(key, int) else next(i for i in range(len(vn)) if nm(i) == key)
        L = sorted([r for r in J['rows'] if r[c['vi']] == vi], key=lambda r: r[c['d']])
        s0 = next((r[c['d']] for r in L if (g(r, 'starveN') or 0) > 0), None)
        print(f'### {nm(vi)} — 굶기 시작 {s0} · 해 1 굶어 죽음 {n}\n')
        print('| 날 | 사람 | 쓴 K | a × 지금 일꾼(사람 단위) | 식량 칸 지금 일꾼 | a × 일꾼 ÷ 칸 | 식량 일꾼 · 빈 식량 자리 | 실제 흐름 ÷ 사람 | 출생(10날) | 굶는 사람 |')
        print('|---|---|---|---|---|---|---|---|---|---|')
        f2 = lambda x: '—' if x is None else (f'{x:.2f}' if isinstance(x, float) else str(x))
        for r in L:
            d = r[c['d']]
            if s0 is None or d < s0 - 90 or d > s0 + 20 or d % 10: continue
            born = sum((g(x, 'born') or 0) for x in L if d - 10 < x[c['d']] <= d)
            ha, hc = g(r, 'hAct'), g(r, 'hCell'); N = r[c['N0']]
            print(f'| {d} | {N} | {f2(g(r, "K"))} | {f2(ha)} | {f2(hc)} | {f2(ha / hc if ha is not None and hc else None)} | {f2(g(r, "cntF"))} · {f2((g(r, "capF") or 0) - (g(r, "cntF") or 0))} | {f2((g(r, "prodFE") or 0) / N if N else None)} | {born} | {g(r, "starveN") or 0} |')
        print()

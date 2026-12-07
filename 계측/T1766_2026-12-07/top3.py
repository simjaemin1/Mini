# T1766 끊는 규칙 — 해 1 굶어 죽음이 만충 바탕을 넘은 판의 가장 많이 굶은 세 마을 날 줄(굶기 90날 앞 ~ 굶기 · 10날마다)
#   python3 top3.py <이름>=<obs.json> …
import json, sys, collections as C
for a in sys.argv[1:]:
    name, f = a.split('=', 1); J = json.load(open(f)); c = {x: i for i, x in enumerate(J['cols'])}
    g = lambda r, k: r[c[k]] if k in c and c[k] < len(r) else None
    D = C.Counter(x[1] for x in J['deaths'] if x[0] <= 365)
    print(f'\n## {name} — 해 1 굶어 죽음 {sum(D.values())} · 가장 많은 셋\n')
    for vi, nd in D.most_common(3):
        L = sorted([r for r in J['rows'] if r[c['vi']] == vi], key=lambda r: r[c['d']])
        S = next(r[c['d']] for r in L if (r[c['starveN']] or 0) > 0)
        print(f"### {J['vill'][vi]} — 굶기 시작 {S} · 해 1 굶어 죽음 {nd}\n")
        print('| 날 | 사람 | 쓴 K | 식량 칸 real 날값 · 자리 · 땔감(쓴) | a(지나온 평균 거둠/일꾼) · 그날 거둠/일꾼 | 식량 일꾼 · 빈 식량 자리 | 흐름 ÷ 사람 | 곳간 날치 | 출생(10날) | 로지스틱 · 건강 · 행복 · 위신 |')
        print('|---|---|---|---|---|---|---|---|---|---|')
        for i, r in enumerate(L):
            d = r[c['d']]
            if d < S - 90 or d > S or ((S - d) % 10 and d != S): continue
            N = max(1, r[c['N0']]); w = g(r, 'cntF') or 0
            fl = ((g(r, 'prodFE') or 0) + (g(r, 'impFE') or 0) - (g(r, 'expFE') or 0)) / N
            b10 = sum((x[c['born']] or 0) for x in L if d - 9 <= x[c['d']] <= d)
            f = lambda x, n=1: '—' if x is None else f'{x:.{n}f}'
            print(f"| {d} | {r[c['N0']]} | {f(r[c['K']])} | {f(g(r, 'kReal'))} · {f(r[c['slot']])} · {f(r[c['fuel']])} | {f(g(r, 'dA'), 2)} · {f((g(r, 'prodFE') or 0) / w if w else None, 2)} | {f(w)} · {f((g(r, 'capF') or 0) - w)} | {fl:.2f} | {(r[c['FE']] or 0) / N:.1f} | {b10} | {r[c['logi']]} · {r[c['health']]} · {r[c['happy']]} · {r[c['prest']]} |")
        print()

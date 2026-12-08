# T1777 가장 굶은 세 마을 날 줄(굶기 90날 앞 ~ 굶기 + 20 · 10날마다) — 사람 · 쓴 K · K 를 묶은 칸 · 곳간 날치 · 실제 흐름 ÷ 사람 · 출생(10날) · 굶는 사람
#   + 굶기 90날 앞 K ↔ 사람 · 출생이 굶음보다 몇 날 먼저 멎었나(굶기 앞 마지막 출생 날)
#   python3 top3.py <이름>=<obs.json> …
import json, sys, collections as C
for a in sys.argv[1:]:
    name, f = a.split('=', 1); J = json.load(open(f)); c = {x: i for i, x in enumerate(J['cols'])}
    g = lambda r, k: r[c[k]] if k in c and c[k] < len(r) else None
    D = C.Counter(x[1] for x in J['deaths'] if x[0] <= 365)
    vn = J['vill']; nm = lambda i: vn[i]['name'] if isinstance(vn[i], dict) else vn[i]
    print(f'\n## {name} — 해 1 굶어 죽음 {sum(D.values())} · 가장 많은 셋\n')
    for key, n in D.most_common(3):
        vi = key if isinstance(key, int) else next(i for i in range(len(vn)) if nm(i) == key)
        L = sorted([r for r in J['rows'] if r[c['vi']] == vi], key=lambda r: r[c['d']]); B = {r[c['d']]: r for r in L}
        s0 = next((r[c['d']] for r in L if (g(r, 'starveN') or 0) > 0), None)
        lb = max((r[c['d']] for r in L if r[c['d']] < s0 and (g(r, 'born') or 0) > 0), default=None)
        r90 = B.get(s0 - 90)
        print(f'### {nm(vi)} — 굶기 시작 {s0} · 해 1 굶어 죽음 {n} · 굶기 90날 앞 K {g(r90, "K")} ↔ 사람 {r90[c["N0"]] if r90 else None} · 굶기 앞 마지막 출생 날 {lb} → 굶기 {None if lb is None else s0 - lb}날 앞에 멎음\n')
        print('| 날 | 사람 | 쓴 K | K 를 묶은 칸 | 곳간 날치 | 실제 흐름 ÷ 사람 | 출생(10날) | 굶는 사람 |'); print('|---|---|---|---|---|---|---|---|')
        f2 = lambda x: '—' if x is None else (f'{x:.2f}' if isinstance(x, float) else str(x))
        for r in L:
            d = r[c['d']]
            if d < s0 - 90 or d > s0 + 20 or d % 10: continue
            K, sl, fu, N = g(r, 'K'), g(r, 'slot'), g(r, 'fuel'), r[c['N0']]
            dev = '—' if None in (K, sl, fu) else ('식량' if K < min(sl, fu) - 1e-6 else ('자리' if sl <= fu else '땔감'))
            born = sum((g(x, 'born') or 0) for x in L if d - 10 < x[c['d']] <= d)
            print(f'| {d} | {N} | {f2(K)} | {dev} | {f2((g(r, "FE") or 0) / N if N else None)} | {f2((g(r, "prodFE") or 0) / N if N else None)} | {born} | {g(r, "starveN") or 0} |')
        print()

# T1780 ① 항별 표 — 굶은 다섯 마을 · 쓴 K(= 0.97 EMA of 그날 식량 칸 · 관찰기 tK 와 날마다 맞음)를 항으로: 들여옴 · 밭 · 물고기 · 사냥 · 채집(지금 일꾼) · 새 사람 몫
#   항마다 같은 0.97 EMA(합 = 쓴 K) ↔ 그날 실제 30날 평균(들여옴 impFE · 밭 aGrain + aGrainBy · 물고기 aFish + aSea · 사냥 aMeat · 채집 aForage + aAcorn)
#   python3 terms.py <obs.json> <마을이름>[:<시드표시>] …
import json, sys, collections as C, statistics as st
J = json.load(open(sys.argv[1])); c = {x: i for i, x in enumerate(J['cols'])}
g = lambda r, k: (r[c[k]] if k in c and c[k] < len(r) and r[c[k]] is not None else 0)
vn = J['vill']; nm = lambda i: vn[i]['name'] if isinstance(vn[i], dict) else vn[i]
TK = ['tImp', 'tFarm', 'tFish', 'tHunt', 'tFor', 'tNew']; TN = ['들여옴', '밭', '물고기', '사냥', '채집', '새 사람']
AC = [['impFE'], ['aGrain', 'aGrainBy'], ['aFish', 'aSea'], ['aMeat'], ['aForage', 'aAcorn']]
summ = []
for want in sys.argv[2:]:
    vi = next(i for i in range(len(vn)) if nm(i) == want)
    L = sorted([r for r in J['rows'] if r[c['vi']] == vi], key=lambda r: r[c['d']])
    s0 = next((r[c['d']] for r in L if g(r, 'starveN') > 0), None)
    E = [None] * 6; rows = []; acc = C.defaultdict(lambda: [0.0, 0.0])
    for i, r in enumerate(L):
        for j, k in enumerate(TK):
            x = g(r, k); E[j] = x if E[j] is None else 0.97 * E[j] + 0.03 * x
        d = r[c['d']]
        if d < s0 - 120 or d > s0: continue
        W = L[max(0, i - 29):i + 1]
        act = [st.mean(sum(g(w, k) for k in ks) for w in W) for ks in AC]
        for j in range(5): acc[j][0] += E[j]; acc[j][1] += act[j]
        if d % 10 == 0: rows.append((d, r[c['N0']], g(r, 'K'), list(E), act, g(r, 'FE') / max(1, r[c['N0']])))
    print(f'\n### {want} — 굶기 시작 {s0} · 날 {s0 - 120} ~ {s0}\n')
    print('| 날 | 사람 | 쓴 K | ' + ' | '.join(f'{n} 칸 ↔ 실제' for n in TN[:5]) + ' | 새 사람 몫 | 곳간 날치 |'); print('|---|---|---|' + '---|' * 7)
    f = lambda x: f'{x:.1f}'
    for d, N, K, Ek, act, fd in rows:
        print(f'| {d} | {N} | {f(K)} | ' + ' | '.join(f'{f(Ek[j])} ↔ {f(act[j])}' for j in range(5)) + f' | {f(Ek[5])} | {f(fd)} |')
    rat = [(TN[j], acc[j][0] / acc[j][1] if acc[j][1] > 0 else (float('inf') if acc[j][0] > 0.5 else None), acc[j][0] - acc[j][1]) for j in range(5)]
    big = max(rat, key=lambda x: x[2])
    print('\n칸 ÷ 실제(창 합): ' + ' · '.join(f'{n} {"—" if q is None else ("∞" if q == float("inf") else f"{q:.2f}")}' for n, q, _ in rat) + f' · **실제보다 가장 크게 읽은 항(사람 단위 차): {big[0]} +{big[2] / max(1, len(rows) * 10):.1f}/날**')

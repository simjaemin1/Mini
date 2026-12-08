# 나쁜 마을 날 줄 — python3 -I cut.py <obs> [마을 이름 …] — 이름 없으면 큰 날이 가장 많은 셋. 마을마다 가장 큰 떠남 날 앞 8날 · 뒤 4날
import json, sys, collections as C
J = json.load(open(sys.argv[1])); c = {x: i for i, x in enumerate(J['cols'])}; R = J['rows']
nm = lambda i: (J['vill'][i]['name'] if isinstance(J['vill'][i], dict) else J['vill'][i])
want = sys.argv[2:]
big = C.Counter(r[c['vi']] for r in R if r[c['walkOut']] > 0 and r[c['walkOut']] > r[c['N0']] / 10)
vs = [i for i in range(len(J['vill'])) if nm(i) in want] if want else [v for v, _ in big.most_common(3)]
f = lambda x, p=2: '—' if x is None else f'{x:.{p}f}'
for v in vs:
    L = [r for r in R if r[c['vi']] == v]
    if not L: continue
    w = max(L, key=lambda r: r[c['walkOut']])
    print(f"\n### {nm(v)} — 큰 날 {big.get(v, 0)} · 떠남 합 {sum(r[c['walkOut']] for r in L)} · 가장 큰 날 {w[c['d']]}({w[c['walkOut']]})\n")
    print('| 날 | 사람 앞 | c(N) | c(N+1) 식량 · 침상 | P 읽기 | 그날 실제 거둠 | 들여옴 읽기 | 곳간 날 | 출생 | 떠남 | 닿음 |')
    print('|---|---|---|---|---|---|---|---|---|---|---|')
    d0 = w[c['d']]
    for r in L:
        if d0 - 8 <= r[c['d']] <= d0 + 4:
            print(f"| {r[c['d']]} | {r[c['N0']]} | {f(r[c['cN']])} | {f(r[c['cFN1']])} · {f(r[c['cBN1']])} | {f(r[c['rP']], 1)} | {f(r[c['prodFE']], 1)} | {f(r[c['rImp']], 1)} | {r[c['FE']] / max(1, r[c['N0']]):.1f} | {r[c['born']]} | {r[c['walkOut']]} | {r[c['walkIn']]} |")

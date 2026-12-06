# T1782 — 들여옴이 따라가는 것: 마을 · 30날 창(날 1~730)마다 들여옴 ↔ 치른 값(제 값) · 식량 아닌 생산 값 · 낼 것 값 · 사람 · 먹을 것 받은 정산 수 — 순위 상관(스피어만)
import json, collections as C
def rk(x):
    o = sorted(range(len(x)), key=lambda i: x[i]); r = [0] * len(x)
    for j, i in enumerate(o): r[i] = j
    return r
def sp(a, b):
    ra, rb = rk(a), rk(b); n = len(a); ma = sum(ra) / n; mb = sum(rb) / n
    num = sum((x - ma) * (y - mb) for x, y in zip(ra, rb)); da = sum((x - ma) ** 2 for x in ra) ** .5; db = sum((y - mb) ** 2 for y in rb) ** .5
    return num / (da * db) if da and db else 0
for s in ['1020', '7', '505']:
    J = json.load(open(f'/tmp/t1782/r-margx-{s}.obs.json')); c = {k: i for i, k in enumerate(J['cols'])}
    W = C.defaultdict(lambda: C.defaultdict(float))
    for r in J['rows']:
        d = r[c['d']]
        if d > 730: continue
        A = W[(r[c['vi']], (d - 1) // 30)]
        for k in ('trArrFE', 'trPayVh', 'trProdV', 'trExpV', 'N0', 'trSetFood', 'trDep', 'trNoSel'): A[k] += r[c[k]] or 0
    K = [A for A in W.values() if A['N0'] > 0]
    imp = [A['trArrFE'] for A in K]
    print(s, len(K), ' · '.join(f"{k} {sp(imp, [A[k] for A in K]):+.2f}" for k in ('trPayVh', 'trProdV', 'trExpV', 'N0', 'trSetFood', 'trDep', 'trNoSel')))

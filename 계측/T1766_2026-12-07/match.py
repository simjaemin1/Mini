# T1766 ① 그림자 K_실(T1765 kreal.py 자 · 관측 칸에서 셈) ↔ 실제 칸 `v._t1766K`(sim 이 그날 쓴 식량 칸 날값) 날마다 맞대기
#   python3 match.py <obs.json>
import json, sys, statistics as st, collections as C
sys.path.insert(0, __file__.rsplit('/', 1)[0]); from kreal import kreal
J = json.load(open(sys.argv[1])); c = {x: i for i, x in enumerate(J['cols'])}
g = lambda r, k: (r[c[k]] if c[k] < len(r) and r[c[k]] is not None else None)
byV = C.defaultdict(list)
for r in J['rows']: byV[r[c['vi']]].append(r)
n = same = 0; rel = []; first = None
for vi, L in byV.items():
    L.sort(key=lambda r: r[c['d']]); ema = 0.0; hist = []
    for r in L:
        ema = 0.99 * ema + 0.01 * (g(r, 'impFE') or 0); N = r[c['N0']]; cnt = g(r, 'cntF') or 0; cap = g(r, 'capF') or 0
        win = [h for h in hist if h[0] > r[c['d']] - 365]; sw = sum(h[2] for h in win)
        hist.append((r[c['d']], g(r, 'prodFE') or 0, cnt))
        if N <= 0 or sw <= 0 or g(r, 'kReal') is None: continue
        ks = kreal(ema, sum(h[1] for h in win) / sw, cnt, max(0, cap - cnt), N); kr = g(r, 'kReal')
        n += 1; d = abs(ks - kr) / max(1e-9, abs(kr)); rel.append(d); same += d < 0.01
        if d >= 0.01 and first is None: first = (r[c['d']], J['vill'][vi], round(ks, 2), round(kr, 2))
q = sorted(rel)
print(f"마을-날 {n:,} · 1 % 안 {100 * same / n:.1f} % · 어긋남 가운데 {100 * st.median(rel):.2f} % · 95 % 자리 {100 * q[int(0.95 * len(q))]:.1f} % · 첫 어긋남(1 % 넘음) {first}")

# T2022 꺼진 길 표(판 0): python3 -I tab22.py <k825 probe> <k1095 probe> <KD probe(1,001 ~ 1,200 · food 길)>
#   세계: 몸 · 낳음 · 잡힘(body.w.st) · 사냥꾼-날(econ `hunters` 날 합) · 고기 econ · 50날 칸
#   무리: 날 1 ~ 1,000 은 탐침에 무리별 몸 칸이 없다(`homes` 는 T1936 부터) → land.game ÷ 날 1 land.game(= 몸 ÷ N0 · 바닥 0.05) × N0(KD `homes` 의 N0)로 어림 · 1,001 ~ 는 `homes` 그대로
#   무리 낳음은 탐침에 없다 → 번식 식(7날 · 7 × 0.002 × (1 − n/K) × n · K = 서식 칸 × 100 ÷ 5,000)으로 무리마다 어림하고 칸의 세계 낳음에 맞춰 늘이거나 줄인다 · 무리 잡힘 = 낳음(어림) − Δ몸
import json, sys, statistics as SS
R = {}
for f in sys.argv[1:4]:
    for l in open(f):
        try: o = json.loads(l)
        except Exception: continue
        R[o['d']] = o
ds = sorted(R)
names = [v[0] for v in R[1]['vil']]
base = {v[0]: v[9] for v in R[1]['vil']}
last = R[max(d for d in ds if 'homes' in R[d])]
H = {names[int(k) - 1]: h for k, h in last['homes'].items()}
N0 = {n: H[n][3] for n in names}; CELLS = {n: H[n][2] for n in names}
def nOf(o, n):
    if 'homes' in o:
        return o['homes'][str(names.index(n) + 1)][0], True
    v = o['vil'][names.index(n)]
    if not base.get(n) or v[9] is None: return None, False
    r = v[9] / base[n]
    return (r * N0[n], r > 0.0501)
def hunters(o, n): return o['vil'][names.index(n)][10] or 0
CUT = [1] + list(range(50, 1201, 50))
cov = [d for d in CUT if d in R]
miss = [d for d in range(1, 1201) if d not in R]
print(f'탐침 덮은 날 {len(set(range(1,1201)) - set(miss))}/1,200 · 빈 날 {miss[:10]}{"…" if len(miss) > 10 else ""}\n')
print('## 세계(50날 칸)\n')
print('| 날 | 몸 | 몸 ÷ 처음 | 낳음 | 잡힘 | 사냥꾼(그날) | 사냥꾼-날 | 한 사람-날 잡힘 | 고기 econ(칸 합) | 사람 |')
print('|---|---|---|---|---|---|---|---|---|---|')
W = lambda o: o['body']['w']
start = W(R[1])['st']['start']
rows = []
prev = None
for d in cov:
    o = R[d]; st = W(o)['st']
    if prev is None:
        print(f"| {d} | {W(o)['alive']} | {W(o)['alive']/start:.3f} | — | — | {o['hunters']} | — | — | — | {o['pop']} |")
    else:
        a = prev; sa = W(R[a])['st']
        b = st['born'] - sa['born']; k = st['died']['hunt'] - sa['died']['hunt']
        hd = sum(R[x]['hunters'] for x in ds if a < x <= d); meat = sum(R[x]['meat'] for x in ds if a < x <= d)
        rows.append((a, d, W(R[a])['alive'], W(o)['alive'], b, k, hd))
        print(f"| {d} | {W(o)['alive']} | {W(o)['alive']/start:.3f} | {b} | {k} | {o['hunters']} | {hd} | {k/max(1,hd):.4f} | {meat:.0f} | {o['pop']} |")
    prev = d
# 무리 열(처음 몸 많은 순)
top = sorted(names, key=lambda n: -N0[n])[:10]
print('\n## 무리 열 곳(처음 몸 많은 순 · 몸은 날 1,000 까지 어림 — 5 % 밑은 "<5%")\n')
print('| 무리터 | N0 · 서식 칸 | ' + ' | '.join(str(d) for d in cov) + ' |')
print('|---|---|' + '---|' * len(cov))
for n in top:
    cells = []
    for d in cov:
        x, ok = nOf(R[d], n)
        cells.append('—' if x is None else (f'{x:.0f}' if ok else '<5%') + f' ({hunters(R[d], n)})')
    print(f'| {n} | {N0[n]} · {CELLS[n]} | ' + ' | '.join(cells) + ' |')
print('\n칸 = 몸 어림 (그날 econ 사냥꾼)')
# 무리-칸 흩뿌림: 밀도 ↔ 사냥꾼 한 사람-날 잡힘
pts = []
for a, d, *_ in rows:
    span = [x for x in ds if a < x <= d]
    est = {}
    for n in names:
        if not N0[n]: continue
        xa, oka = nOf(R[a], n); xd, okd = nOf(R[d], n)
        if xa is None or xd is None or not oka: continue
        K = CELLS[n] * 100 / 5000
        bb = (len(span) / 7) * 7 * 0.002 * max(0, 1 - xa / K) * xa if K > 0 else 0
        est[n] = [xa, xd, bb, sum(hunters(R[x], n) for x in span), okd]
    wb = W(R[d])['st']['born'] - W(R[a])['st']['born']; sb = sum(e[2] for e in est.values())
    f = wb / sb if sb > 0 else 0
    for n, (xa, xd, bb, hd, okd) in est.items():
        if hd <= 0 or not okd: continue
        kill = max(0, bb * f - (xd - xa))
        pts.append((xa / N0[n], kill / hd, n, a, d, hd))
bins = [(0.5, 1.01), (0.2, 0.5), (0.1, 0.2), (0.05, 0.1)]
print('\n## 밀도 ↔ 사냥꾼 한 사람-날 잡힘(무리-칸 · 칸 머리 몸 ÷ N0 · 칸 끝도 5 % 위인 칸만)\n')
print('| 몸 ÷ 처음 몸 | 무리-칸 수 | 사냥꾼-날 합 | 잡힘(어림) 합 | 한 사람-날 잡힘 | 칸별 가운데 |')
print('|---|---|---|---|---|---|')
for lo, hi in bins:
    P = [p for p in pts if lo <= p[0] < hi]
    if not P: print(f'| {lo} ~ {min(hi,1)} | 0 | | | | |'); continue
    hd = sum(p[5] for p in P); kl = sum(p[1] * p[5] for p in P)
    print(f'| {lo} ~ {min(hi,1)} | {len(P)} | {hd} | {kl:.1f} | {kl/hd:.4f} | {SS.median(p[1] for p in P):.4f} |')
json.dump(pts, open('pts22.json', 'w'), ensure_ascii=False)

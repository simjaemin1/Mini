# T2022 ③ 버티는 선(판 0): 무리마다 "낳음 = 잡힘"이 되는 사냥꾼 수 — python3 -I sus22.py <KD probe> [pts22.json]
#   낳음/날 = 0.002 × n × (1 − n/K)(beast-body breedWeek · L_GAMER · 7날마다 7배) · K = 서식 칸 × 100 ÷ 5,000
#   사냥꾼 한 사람-날 잡힘 = a × (n ÷ N0) — a 는 표 2 흩뿌림(무리-칸)에서 맞춤(잡힘 합 ÷ Σ 밀도 × 사냥꾼-날)
import json, sys
pts = json.load(open(sys.argv[2] if len(sys.argv) > 2 else 'pts22.json'))
a = sum(p[1] * p[5] for p in pts) / sum(p[0] * p[5] for p in pts)
last = None
for l in open(sys.argv[1]):
    try: o = json.loads(l)
    except Exception: continue
    if 'homes' in o: last = o
names = [v[0] for v in last['vil']]
FOOD_PER_KILL = float(sys.argv[3]) if len(sys.argv) > 3 else 9.0
print(f'맞춘 a = {a:.4f}(몸 ÷ N0 = 1 일 때 사냥꾼 한 사람-날 잡힘) · 한 마리 = 먹을 것 {FOOD_PER_KILL:.1f}(사람-날 · 한 사람 하루 1.0)\n')
print('| 무리터 | N0 | K | 지금 몸(1,200) | 버티는 사냥꾼: 몸 K/2 · K/10 · 지금 | K/2 일 때 한 해 낳음(마리) · 먹여 살리는 사람 |')
print('|---|---|---|---|---|---|')
rows = []
for k, h in last['homes'].items():
    n0, cells, now = h[3], h[2], h[0]
    if n0 <= 0: continue
    K = cells * 100 / 5000
    def hs(n):
        if n <= 0 or K <= 0: return 0
        b = 0.002 * n * max(0, 1 - n / K); c = a * n / n0
        return b / c if c > 0 else 0
    yr = 0.002 * (K / 2) * 0.5 * 365
    rows.append((n0, names[int(k) - 1], K, now, hs(K / 2), hs(K / 10), hs(now), yr, yr * FOOD_PER_KILL / 365))
rows.sort(reverse=True)
for n0, nm, K, now, h2, h10, hn, yr, ppl in rows[:12]:
    print(f'| {nm} | {n0} | {K:.0f} | {now} | {h2:.2f} · {h10:.2f} · {hn:.2f} | {yr:.1f} · {ppl:.2f} |')
import statistics as S
print(f'\n무리 {len(rows)} 곳 · 버티는 사냥꾼(K/2) 가운데 {S.median(r[4] for r in rows):.2f} · 가장 큰 {max(r[4] for r in rows):.2f} · K/2 한 해 낳음 합 {sum(r[7] for r in rows):.0f} 마리 = 먹여 살리는 사람 {sum(r[8] for r in rows):.1f}')

# 덧붙임 — 505 에서 ⓚ₂ 가 왜 더 죽이나: T1807 Ⓑ ↔ Ⓑ + ⓚ₂ 505 뜬 날 ~ 덩이 2 · python3 -I k2why.py
import json, collections as C
A = json.load(open('/tmp/t1807/s-B-505.obs.json')); B = json.load(open('/tmp/t1807/s-Bk2-505.obs.json'))
c = {x: i for i, x in enumerate(A['cols'])}
nm = lambda J, i: (J['vill'][i]['name'] if isinstance(J['vill'][i], dict) else J['vill'][i])
D0, BOT, D1 = 266, 295, 465
def idx(J): return {nm(J, i): i for i in range(len(J['vill']))}
IA, IB = idx(A), idx(B)
def per(J, I, name, a, b):
    v = I.get(name); R = [r for r in J['rows'] if r[c['vi']] == v and a <= r[c['d']] <= b]
    if not R: return None
    born = sum(r[c['born']] for r in R); out = sum((r[c['walkOut']] or 0) for r in R); dead = sum(1 for x in J['deaths'] if x[1] == v and a <= x[0] <= b)
    r0, r1 = R[0], R[-1]; g = lambda r: r[c['FE']] / max(1, r[c['N0']])
    win = sum((r[c['walkIn']] or 0) for r in R)
    return dict(born=born, out=out, dead=dead, win=win, N0=r0[c['N0']], N1=r1[c['N1']], K0=r0[c['K']], g0=g(r0))
fd = lambda J, I, n: min([x[0] for x in J['deaths'] if x[1] == I.get(n)], default='—')
dB = C.Counter(nm(B, x[1]) for x in B['deaths'] if D0 <= x[0] <= D1)
print('| 마을 | 굶어 죽음 Ⓑ ↔ Ⓑ+ⓚ₂ | 출생 뜬 날~바닥(266~295) | 출생 266~465 | K 뜬 날 | 사람 266 → 295 | 곳간 날치 266 | 떠남 266~465 | 닿음 266~465 | 출생 296~365(첫 겨울) | 첫 죽음 날 |')
print('|---|---|---|---|---|---|---|---|---|---|---|')
for n, _ in dB.most_common(5):
    a, b = per(A, IA, n, D0, D1), per(B, IB, n, D0, D1); w1a, w1b = per(A, IA, n, 296, 365), per(B, IB, n, 296, 365); a0, b0 = per(A, IA, n, D0, BOT), per(B, IB, n, D0, BOT)
    print(f"| {n} | {a['dead']} ↔ {b['dead']} | {a0['born']} ↔ {b0['born']} | {a['born']} ↔ {b['born']} | {a['K0']:.0f} ↔ {b['K0']:.0f} | {a0['N0']} → {a0['N1']} ↔ {b0['N0']} → {b0['N1']} | {a['g0']:.1f} ↔ {b['g0']:.1f} | {a['out']} ↔ {b['out']} | {a['win']} ↔ {b['win']} | {w1a['born']} ↔ {w1b['born']} | {fd(A, IA, n)} ↔ {fd(B, IB, n)} |")
def world(J, a, b):
    R = [r for r in J['rows'] if a <= r[c['d']] <= b]; last = max(r[c['d']] for r in R)
    return sum(r[c['born']] for r in R), sum(r[c['N1']] for r in R if r[c['d']] == last), sum(1 for x in J['deaths'] if a <= x[0] <= b)
for lab, a, b in [('뜬 날 ~ 바닥(266 ~ 295)', D0, BOT), ('바닥 뒤 ~ 덩이 2 끝(296 ~ 465)', BOT + 1, D1)]:
    wa, wb = world(A, a, b), world(B, a, b)
    print(f'| 세계 {lab} | 출생 {wa[0]} ↔ {wb[0]} · 끝 사람 {wa[1]:,} ↔ {wb[1]:,} · 굶어 죽음 {wa[2]} ↔ {wb[2]} |')

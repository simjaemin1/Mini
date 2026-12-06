# T1769 덧붙임 표 — ⓕ 부팅 + 묶음 ⓚ ↔ ⓕ 바탕 · 사람 날 365 · 730 · 800 · 굶어 죽음 해 1 / 해 2 · 날 730 K:생산 이 묶은 마을 수
#   python3 fboot.py <이름>=<obs.json>[,<바탕 obs>] …
import json, sys, collections as C
def load(f):
    J = json.load(open(f)); c = {x: i for i, x in enumerate(J['cols'])}; return J, c
def pop(J, c, d): return sum(r[c['N0']] for r in J['rows'] if r[c['d']] == d)
def deaths(J):
    D = J.get('deaths', []); y1 = sum(1 for x in D if x[0] <= 365); return y1, len(D) - y1
def bound(J, c, d):
    n = 0
    for r in J['rows']:
        if r[c['d']] != d: continue
        p, s, f = r[c['prod']], r[c['slot']], r[c['fuel']]
        if p is not None and s is not None and f is not None and p <= s and p <= f: n += 1
    return n
print('| 판 | 사람 날 365 · 730 · 800 | ⓕ 바탕 % 날 365 · 730 · 800 | 굶어 죽음 해 1 / 해 2 | 날 730 K:생산 이 묶은 마을 | 마을 |')
print('|---|---|---|---|---|---|')
for arg in sys.argv[1:]:
    name, fs = arg.split('=', 1); f, *b = fs.split(',')
    J, c = load(f); P = [pop(J, c, d) for d in (365, 730, 800)]
    if b:
        JB, cb = load(b[0]); PB = [pop(JB, cb, d) for d in (365, 730, 800)]; pc = ' · '.join(f'{100 * x / y:.0f}' for x, y in zip(P, PB))
    else: pc = '바탕'
    y1, y2 = deaths(J); nv = len({r[c['vi']] for r in J['rows']})
    print(f'| {name} | {" · ".join(f"{x:,}" for x in P)} | {pc} | {y1} / {y2} | {bound(J, c, 730)} | {nv} |')

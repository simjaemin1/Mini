# T1780 한 표 — marg + MOD(T1763) · margx + MOD · ㉠ · ㉡(이 카드) · ⓡ 800날 · 만충 바탕(T1763 r-full)
#   python3 tab.py
import json, collections as C
B = {'1020': 255, '7': 160, '505': 327}
ARMS = [('marg + MOD', '/tmp/t1763/r-mod-{s}.obs.json'), ('margx + MOD', '/tmp/t1780/r-margx-{s}.obs.json'), ('㉠ margx-i0 + MOD', '/tmp/t1780/r-margx-i0-{s}.obs.json'), ('㉡ margx-n0 + MOD', '/tmp/t1780/r-margx-n0-{s}.obs.json')]
BASE = '/tmp/t1763/r-full-{s}.obs.json'
def L(f):
    J = json.load(open(f)); c = {x: i for i, x in enumerate(J['cols'])}; return J, c
def pop(J, c, d): return sum(r[c['N0']] for r in J['rows'] if r[c['d']] == d)
print('| 읽기 · 시드 | 굶어 죽음 해 1 / 해 2 | 굶어 죽은 마을 | 사람 날 365 · 730 · 800(만충 바탕 %) | K < 사람 날 출생 몫 % 해 1 · 전체 | 날 730 K:생산 이 묶은 마을 |')
print('|---|---|---|---|---|---|')
for name, pat in ARMS:
    for s in ('1020', '7', '505'):
        J, c = L(pat.format(s=s)); JB, cb = L(BASE.format(s=s))
        D = J['deaths']; y1 = sum(1 for x in D if x[0] <= 365); vd = len({x[1] for x in D})
        P = [pop(J, c, d) for d in (365, 730, 800)]; PB = [pop(JB, cb, d) for d in (365, 730, 800)]
        b1 = bk1 = b = bk = 0; nb = 0
        for r in J['rows']:
            n = r[c['born']] or 0; k = r[c['K']]; under = k is not None and k < r[c['N0']]
            b += n; bk += n if under else 0
            if r[c['d']] <= 365: b1 += n; bk1 += n if under else 0
            if r[c['d']] == 730:
                sl, fu = r[c['slot']], r[c['fuel']]   # 쓴 K 가 자리 · 땔감보다 낮으면 식량 칸이 묶음(관측 칸 prod 는 real · hyb 에서 덮인 값이 아님)
                if None not in (k, sl, fu) and k < min(sl, fu) - 1e-6: nb += 1
        cut = ' ⚠' if y1 > B[s] else ''
        print(f'| {name} {s}{cut} | {y1} / {len(D) - y1} | {vd} | {" · ".join(f"{x:,}" for x in P)} ({" · ".join(f"{100 * x / y:.0f}" for x, y in zip(P, PB))}) | {100 * bk1 / max(1, b1):.1f} · {100 * bk / max(1, b):.1f} | {nb} |')

FB = {'1020': '/tmp/t1769/f-base-1020.obs.json', '7': '/tmp/t1769/f-base-7.obs.json', '505': '/tmp/t1763/f-full-505.obs.json'}
FA = [('marg + MOD', {'1020': '/tmp/t1769/f-k-1020.obs.json', '7': '/tmp/t1769/f-k-7.obs.json', '505': '/tmp/t1763/f-mod-505.obs.json'}), ('margx + MOD', {s: f'/tmp/t1777/f-margx-{s}.obs.json' for s in ('1020', '7', '505')}), ('㉠ margx-i0 + MOD', {s: f'/tmp/t1780/f-margx-i0-{s}.obs.json' for s in ('1020', '7', '505')})]
print('\n## ⓕ 부팅(800날)\n')
print('| 읽기 · 시드 | 굶어 죽음 해 1 / 해 2 | 사람 날 365 · 730 · 800(ⓕ 바탕 %) | 날 730 K:생산 이 묶은 마을 |'); print('|---|---|---|---|')
for name, M in FA:
    for s in ('1020', '7', '505'):
        J, c = L(M[s]); JB, cb = L(FB[s]); D = J['deaths']; y1 = sum(1 for x in D if x[0] <= 365)
        P = [pop(J, c, d) for d in (365, 730, 800)]; PB = [pop(JB, cb, d) for d in (365, 730, 800)]
        nb = sum(1 for r in J['rows'] if r[c['d']] == 730 and None not in (r[c['K']], r[c['slot']], r[c['fuel']]) and r[c['K']] < min(r[c['slot']], r[c['fuel']]) - 1e-6)
        print(f'| {name} {s} | {y1} / {len(D) - y1} | {" · ".join(f"{x:,}" for x in P)} ({" · ".join(f"{100 * x / y:.0f}" for x, y in zip(P, PB))}) | {nb} |')

FIVE = {'1020': ['농촌18', '농촌9', '농촌8'], '7': ['농촌18'], '505': ['농촌14']}
print('\n## 다섯 마을 해 1 굶어 죽음(1020 농촌18 · 농촌9 · 농촌8 · 7 농촌18 · 505 농촌14)\n')
print('| 읽기 | ' + ' | '.join(f'{s} {v}' for s in FIVE for v in FIVE[s]) + ' |'); print('|---|' + '---|' * 5)
for name, pat in ARMS:
    cells = []
    for s in FIVE:
        J, c = L(pat.format(s=s)); vn = J['vill']; nm = lambda i: vn[i]['name'] if isinstance(vn[i], dict) else vn[i]
        D = C.Counter(nm(x[1]) if isinstance(x[1], int) else x[1] for x in J['deaths'] if x[0] <= 365)
        cells += [str(D.get(v, 0)) for v in FIVE[s]]
    print(f'| {name} | ' + ' | '.join(cells) + ' |')

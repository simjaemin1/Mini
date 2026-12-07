# T1783 한 표 — margx + MOD(T1777 · T1780 판) ↔ margxf + MOD(이 카드) · ⓡ 800날 · 만충 바탕(T1763 r-full) · ⓕ 바탕(T1769 · T1763) · 어촌만 따로
#   python3 -I tab.py
import json, os, collections as C
B = {'1020': 255, '7': 160, '505': 327}
S = ('1020', '7', '505')
ARMS = [('margx + MOD', '/tmp/t1780/r-margx-{s}.obs.json'), ('margxf + MOD', '/tmp/t1783/r-margxf-{s}.obs.json')]
BASE = '/tmp/t1763/r-full-{s}.obs.json'
FB = {'1020': '/tmp/t1769/f-base-1020.obs.json', '7': '/tmp/t1769/f-base-7.obs.json', '505': '/tmp/t1763/f-full-505.obs.json'}
FA = [('margx + MOD', '/tmp/t1777/f-margx-{s}.obs.json'), ('margxf + MOD', '/tmp/t1783/f-margxf-{s}.obs.json')]
def L(f):
    J = json.load(open(f)); c = {x: i for i, x in enumerate(J['cols'])}; return J, c
def pop(J, c, d, only=None): return sum(r[c['N0']] for r in J['rows'] if r[c['d']] == d and (only is None or r[c['vi']] in only))
def nm(J, i): v = J['vill'][i]; return v['name'] if isinstance(v, dict) else v
def bound(J, c): return sum(1 for r in J['rows'] if r[c['d']] == 730 and None not in (r[c['K']], r[c['slot']], r[c['fuel']]) and r[c['K']] < min(r[c['slot']], r[c['fuel']]) - 1e-6)
def table(title, arms, base, cut):
    print(f'\n## {title}\n')
    print('| 읽기 · 시드 | 굶어 죽음 해 1 / 해 2 | 굶어 죽은 마을 | 사람 날 365 · 730 · 800(바탕 %) | 날 730 K:생산 이 묶은 마을 | 어촌 사람 날 365 · 730 · 800 | 어촌 굶어 죽음 |')
    print('|---|---|---|---|---|---|---|')
    for name, pat in arms:
        for s in S:
            f = pat.format(s=s)
            if not os.path.exists(f): print(f'| {name} {s} | (안 돎) | | | | | |'); continue
            J, c = L(f); JB, cb = L(base(s)); D = J['deaths']; y1 = sum(1 for x in D if x[0] <= 365)
            P = [pop(J, c, d) for d in (365, 730, 800)]; PB = [pop(JB, cb, d) for d in (365, 730, 800)]
            fish = {i for i in range(len(J['vill'])) if nm(J, i).startswith('어촌')}
            PF = [pop(J, c, d, fish) for d in (365, 730, 800)]; DF = sum(1 for x in D if x[1] in fish)
            mark = ' ⚠' if cut and y1 > B[s] else ''
            print(f'| {name} {s}{mark} | {y1} / {len(D) - y1} | {len({x[1] for x in D})} | {" · ".join(f"{x:,}" for x in P)} ({" · ".join(f"{100 * x / y:.0f}" for x, y in zip(P, PB))}) | {bound(J, c)} | {" · ".join(f"{x:,}" for x in PF)} | {DF} |')
table('ⓡ 800날(만충 바탕 %)', ARMS, lambda s: BASE.format(s=s), True)
table('ⓕ 부팅 800날(ⓕ 바탕 %)', FA, lambda s: FB[s], False)

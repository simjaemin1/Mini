# T1808 표 — python3 -I tab.py [blocks|sum|walk|dead]
import json, sys, collections as C, statistics as ST
D = '/tmp/t1808r'; S = ('1020', '505'); ARMS = ['base', 'share', 'meal']; NAME = {'base': 'Ⓑ + ⓚ₂ 바탕', 'share': '㉮ share', 'meal': '㉯ meal'}
_c = {}
def L(f):
    if f not in _c: J = json.load(open(f)); _c[f] = (J, {x: i for i, x in enumerate(J['cols'])})
    return _c[f]
nm = lambda J, i: (J['vill'][i]['name'] if isinstance(J['vill'][i], dict) else J['vill'][i])
def q(xs, p): xs = sorted(xs); return xs[min(len(xs) - 1, int(p * len(xs)))] if xs else float('nan')
def blk(J, c, a, b):
    R = [r for r in J['rows'] if a <= r[c['d']] <= b]; last = max(r[c['d']] for r in R)
    out = [(r[c['walkOut']] or 0) for r in R]
    big = sum(1 for r, o in zip(R, out) if o > 0 and o > r[c['N0']] / 10)
    mi = max(range(len(R)), key=lambda i: out[i]) if R else 0
    return dict(pop=sum(r[c['N1']] for r in R if r[c['d']] == last), born=sum(r[c['born']] for r in R), dead=sum(1 for x in J['deaths'] if a <= x[0] <= b),
                stv=sum(1 for r in R if (r[c['starveN']] or 0) > 0), out=sum(out), big=big, mx=out[mi], mxs=out[mi] / max(1, R[mi][c['N0']]),
                gq=q([r[c['FE']] / max(1, r[c['N1']]) for r in R if r[c['FE']] is not None], .25))
def blocks():
    for k, t in (('s', '겨울 들머리 뜬 세계(T1803 저장본) 475날'), ('b', 'ⓕ 부팅 800날')):
        print(f'\n## {t} · 100날 덩이\n\n| 팔 · 시드 | 날 | 끝 사람 | 출생 | 굶어 죽음 | 굶는 마을-날 | 떠남 | 큰 날 | 하루 최대(마을 몫) | 곳간 아래 사분위 |\n|---|---|---|---|---|---|---|---|---|---|')
        for a in ARMS:
            for s in S:
                J, c = L(f'{D}/{k}-{a}-{s}.obs.json'); ds = [r[c['d']] for r in J['rows']]; d0, d1 = min(ds), max(ds); x = d0
                while x <= d1:
                    t = blk(J, c, x, min(d1, x + 99))
                    print(f"| {NAME[a]} {s} | {x}–{min(d1, x + 99)} | {t['pop']:,} | {t['born']:,} | {t['dead']} | {t['stv']} | {t['out']:,} | {t['big']} | {t['mx']}({100 * t['mxs']:.0f} %) | {t['gq']:.1f} |"); x += 100
def summ():
    print('\n## 한 판 요약\n\n| 판틀 · 팔 · 시드 | 굶어 죽음(첫 두 덩이 · 다) | 떠남 | 큰 날(덩이 최대) | 하루 최대(마을 몫) | 다시 떠남(닿은 사람 · 30날 안) | 끝 사람 |\n|---|---|---|---|---|---|---|')
    for k in ('s', 'b'):
        for a in ARMS:
            for s in S:
                J, c = L(f'{D}/{k}-{a}-{s}.obs.json'); ds = [r[c['d']] for r in J['rows']]; d0, d1 = min(ds), max(ds); t = J['meta'].get('t1641', {})
                bs = []; x = d0
                while x <= d1: bs.append(blk(J, c, x, min(d1, x + 99))); x += 100
                tot = blk(J, c, d0, d1); mxb = max(bs, key=lambda b: b['mx'])
                d2 = sum(1 for x in J['deaths'] if x[0] <= d0 + 199)
                rp = 100 * t.get('reOut', 0) / max(1, t.get('out', 0))
                print(f"| {k} · {NAME[a]} {s} | {d2} · {len(J['deaths'])} | {tot['out']:,} | {max(b['big'] for b in bs)} | {mxb['mx']}({100 * mxb['mxs']:.0f} %) | {t.get('reOut', 0)} · {t.get('re30', 0)}({rp:.0f} %) | {tot['pop']:,} |")
def walk():
    print('\n## 떠남과 출생\n\n| 판틀 · 팔 · 시드 | 떠남 마을-날 | 앞 30날 출생 0 · 1–2 · 3+ | 떠난 사람 | 빚 > 0 | 식량 일꾼 |\n|---|---|---|---|---|---|')
    for k in ('s', 'b'):
        for a in ARMS:
            for s in S:
                J, c = L(f'{D}/{k}-{a}-{s}.obs.json'); bv = C.defaultdict(dict)
                for r in J['rows']: bv[r[c['vi']]][r[c['d']]] = r[c['born']]
                h = [0, 0, 0]; n = 0
                for r in J['rows']:
                    if (r[c['walkOut']] or 0) <= 0: continue
                    d, v = r[c['d']], r[c['vi']]; b = sum(bv[v].get(x, 0) for x in range(d - 30, d)); n += 1; h[0 if b == 0 else 1 if b <= 2 else 2] += 1
                Lv = J.get('leavers', [])
                fj = sum(1 for x in Lv if x[5] in ('farmer', 'fisher', 'hunter', 'forager'))
                print(f"| {k} · {NAME[a]} {s} | {n} | {' · '.join(f'{100 * x / n:.0f}' for x in h) if n else '—'} % | {len(Lv):,} | {100 * sum(1 for x in Lv if (x[4] or 0) > 0) / max(1, len(Lv)):.0f} % | {100 * fj / max(1, len(Lv)):.0f} % |")
def dead():
    for s in S:
        J, c = L(f'{D}/s-meal-{s}.obs.json')
        dv = C.Counter(x[1] for x in J['deaths']); fd = {}
        for x in J['deaths']: fd[x[1]] = min(fd.get(x[1], 10 ** 9), x[0])
        rows = C.defaultdict(dict)
        for r in J['rows']: rows[r[c['vi']]][r[c['d']]] = r
        print(f'\n### ㉯ meal {s} — 굶어 죽은 마을 위 다섯(겨울 들머리)\n\n| 마을 | 굶어 죽음 | 첫 죽음 날 | 앞 30날 출생 · 떠남 | 몫 c(N) 30날 전 → 하루 전 | 못 먹는 입 ㉮ N(1−c) · ㉯ 모자람(30날 합 · 하루 최대) | 곳간 날치 30날 전 → 하루 전 | 사람 |\n|---|---|---|---|---|---|---|---|')
        for v, n in dv.most_common(5):
            d1 = fd[v]; W = [rows[v][d] for d in range(d1 - 30, d1) if d in rows[v]]
            if not W: print(f'| {nm(J, v)} | {n} | {d1} | (뜬 첫날) |'); continue
            g = lambda r: r[c['FE']] / max(1, r[c['N0']])
            sh = [r[c['N0']] * max(0, 1 - r[c['cN']]) for r in W if r[c['cN']] is not None]; ml = [(r[c['fdS']] or 0) for r in W]
            cs = [r[c['cN']] for r in W if r[c['cN']] is not None]
            print(f"| {nm(J, v)} | {n} | {d1} | {sum(r[c['born']] for r in W)} · {sum((r[c['walkOut']] or 0) for r in W)} | {f'{cs[0]:.2f} → {cs[-1]:.2f}' if cs else '—'} | {sum(sh):.0f}({max(sh, default=0):.1f}) · {sum(ml):.0f}({max(ml):.1f}) | {g(W[0]):.1f} → {g(W[-1]):.1f} | {W[0][c['N0']]} → {W[-1][c['N0']]} |")
w = sys.argv[1] if len(sys.argv) > 1 else 'all'
for k, f in (('sum', summ), ('blocks', blocks), ('walk', walk), ('dead', dead)):
    if w in (k, 'all'): f()

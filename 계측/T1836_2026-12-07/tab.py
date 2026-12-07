# T1836 표 가 = T1834 tab.py · 팔 바탕 · ㉯ · hs · hc
# T1834 표 나 = T1826 tab.py · 팔 + ca · cl
# T1826 표(T1821 tab.py · 팔 바탕 · ㉯ · ㉱) (T1811 tab.py 그대로 · 팔 셋) (T1808 tab.py 바탕 + 셋: 몫 1 밑 첫날 − 곳간 0 첫날 · 곳간 0 마을-날 c · 출생 멎음 ↔ 처음 떠남) — python3 -I tab.py [blocks|sum|walk|dead]
import json, sys, collections as C, statistics as ST
D = '/tmp/t1836r'; S = ('1020', '505'); ARMS = ['base', 'na', 'hs', 'hc']; NAME = {'base': 'Ⓑ + ⓚ₂ 바탕', 'na': '㉯ Bi0+meal', 'la': '㉱ Bi0+lack', 'ca': '㉯ + 팔(C_ATE)', 'cl': '㉱ + 팔(C_ATE)', 'hs': "㉯ + 's'", 'hc': "㉯ + 'c'"}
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
GD = lambda r, c: r[c['FE']] / max(1, r[c['N1']] * r[c['U']])
def lead():
    print('\n## 몫이 곳간보다 먼저 내려오나\n\n| 판틀 · 팔 · 시드 | 곳간 0 에 닿은 마을 | 몫 1 밑 첫날 − 곳간 0 첫날(가운데 · 사분위) | 몫이 먼저 내려온 마을 | 곳간 0 마을-날의 c(N) 가운데 · 그날 실제 먹은 몫 가운데 |\n|---|---|---|---|---|')
    for k in ('s', 'b'):
        for a in ARMS:
            for s in S:
                J, c = L(f'{D}/{k}-{a}-{s}.obs.json'); rows = C.defaultdict(dict)
                for r in J['rows']: rows[r[c['vi']]][r[c['d']]] = r
                df = []; zc = []; ze = []
                for v, R in rows.items():
                    ds = sorted(R); g0 = next((d for d in ds if R[d][c['N1']] > 0 and GD(R[d], c) < 0.05 and d > ds[0]), None)
                    for d in ds:
                        r = R[d]
                        if r[c['N1']] > 0 and GD(r, c) < 0.05 and r[c['cN']] is not None: zc.append(r[c['cN']]); ze.append(max(0, 1 - (r[c['fdS']] or 0) / max(1e-9, r[c['N1']] * r[c['U']])))
                    if g0 is None: continue
                    c0 = next((d for d in ds if g0 - 120 <= d and R[d][c['cN']] is not None and R[d][c['cN']] < 1 - 1e-9), None)
                    df.append((c0 - g0) if c0 is not None else 999)
                n = len(df); fin = sorted(x for x in df)
                print(f"| {k} · {NAME[a]} {s} | {n} | {q(fin, .5)} ({q(fin, .25)} ~ {q(fin, .75)}) | {sum(1 for x in df if x < 0)} / {n} | {ST.median(zc):.3f} · {ST.median(ze):.3f} |" if n else f"| {k} · {NAME[a]} {s} | 0 | — | — | — |")
def bstop():
    for k in ('s', 'b'):
        for a in ARMS:
            for s in S:
                J, c = L(f'{D}/{k}-{a}-{s}.obs.json'); rows = C.defaultdict(dict)
                for r in J['rows']: rows[r[c['vi']]][r[c['d']]] = r
                dv = C.Counter(x[1] for x in J['deaths']); fd = {}
                for x in J['deaths']: fd[x[1]] = min(fd.get(x[1], 10 ** 9), x[0])
                if not dv: continue
                print(f'\n### {k} · {NAME[a]} {s} — 죽은 마을 위 다섯: 출생 멎은 날 ↔ 처음 떠난 날 ↔ 첫 죽음\n\n| 마을 | 굶어 죽음 | 첫 죽음 | 마지막 출생(첫 죽음 앞) | 처음 떠남(첫 죽음 앞 60날 안) | 곳간 0 첫날 | 몫 1 밑 첫날 |\n|---|---|---|---|---|---|---|')
                for v, n in dv.most_common(5):
                    R = rows[v]; F0 = fd[v]; ds = sorted(d for d in R if d < F0)
                    lb = max((d for d in ds if R[d][c['born']] > 0), default=None)
                    fl = min((d for d in ds if d >= F0 - 60 and (R[d][c['walkOut']] or 0) > 0), default=None)
                    g0 = min((d for d in ds if d >= F0 - 120 and GD(R[d], c) < 0.05), default=None)
                    c0 = min((d for d in ds if d >= F0 - 120 and R[d][c['cN']] is not None and R[d][c['cN']] < 1 - 1e-9), default=None)
                    print(f"| {J['vill'][v]} | {n} | {F0} | {lb if lb is not None else '—'} | {fl if fl is not None else '—'} | {g0 if g0 is not None else '—'} | {c0 if c0 is not None else '—'} |")
if __name__ == '__main__':
    m = sys.argv[1] if len(sys.argv) > 1 else 'all'
    for fn, nm_ in ((summ, 'sum'), (lead, 'lead'), (walk, 'walk'), (blocks, 'blocks'), (bstop, 'bstop')):
        if m in ('all', nm_): fn()

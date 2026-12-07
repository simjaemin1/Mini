# T1826 랩 — 상한에 막힌 마을-날 · 그 가운데 잘 곳 묶임 · 떠난 사람 까닭 가름(어림) — python3 -I lab116.py
import json, collections as C
D = '/tmp/t1826r'; RUNS = [('s', '1020'), ('s', '505'), ('b', '1020'), ('b', '505')]
print('| 팔 · 판 | 떠남 마을-날 | 그 가운데 cB < cF | 상한 입 < 1 인데 q* ≥ 1 인 마을-날(막힘) | 그 가운데 cB < cF | 떠난 사람: 굶음만 · 잘 곳만 · 둘 다(어림) |\n|---|---|---|---|---|---|')
for a in ('na', 'la'):
    for k, s in RUNS:
        J = json.load(open(f'{D}/{k}-{a}-{s}.obs.json')); c = {x: i for i, x in enumerate(J['cols'])}; V = J['vill']
        by = {(V[r[c['vi']]], r[c['d']]): r for r in J['rows']}
        P = json.load(open(f'{D}/{k}-{a}-{s}.pr.json')); pc = {x: i for i, x in enumerate(P['cols'])}
        lv = bb = blk = blkB = 0; why = C.Counter()
        for p in P['rows']:
            if p[0] == 'err': continue
            r = by.get((p[pc['v']], p[pc['d']]))
            if r is None: continue
            cb, cf = p[pc['cB']], p[pc['cF']]; bnd = cb is not None and cf is not None and cb < cf - 1e-9
            N = p[pc['N']]; beds = p[pc['beds']]; b = 0 if beds == -1 else min(N, max(0, N - beds)); m = p[pc['mouth']] or 0
            u = m if a == 'na' else ((m - b) / (1 - b / N) if b < N else m)
            w = r[c['walkOut']] or 0
            if w > 0:
                lv += 1; bb += bnd
                if u >= 1 and b < 1: why['u'] += w
                elif b >= 1 and u < 1: why['b'] += w
                else: why['ub'] += w
            if p[pc['q']] is not None and p[pc['q']] >= 1 and m < 1: blk += 1; blkB += bnd
        t = max(1, sum(why.values()))
        print(f"| {a} {k}{s} | {lv} | {bb} ({100*bb/max(1,lv):.0f} %) | {blk:,} | {blkB:,} ({100*blkB/max(1,blk):.0f} %) | {100*why['u']/t:.0f} · {100*why['b']/t:.0f} · {100*why['ub']/t:.0f} % |")

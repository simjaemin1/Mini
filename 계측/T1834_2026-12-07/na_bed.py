# T1834 = T1833 na.py · 팔 A=env(na · la · ca · cl) · D /tmp/t1834r
# T1833 표 나 — ㉯(na): 잘 곳 묶임(cB < cF)으로 막힌 마을-날(q* ≥ 1 · 못 먹은 입 < 1) — python3 -I na.py  (T1823 판 JSON · /tmp/t1823r)
import json, collections as C, statistics as ST
import os; ARM = os.environ.get('A', 'na'); D = '/tmp/t1834r'; RUNS = [('s', '1020'), ('s', '505'), ('b', '1020'), ('b', '505')]
q9 = lambda xs: sorted(xs)[int(.9 * (len(xs) - 1))] if xs else float('nan')
med = lambda xs: ST.median(xs) if xs else float('nan')
print('| 판 | 막힌 마을-날 · 마을 | b 가운데 · 위 10 % | b 대비 앞 30날 닿음 · 출생 · 침상 준 몫(합 ÷ b 합) · 닿음 ≥ b 인 마을-날 몫 | 이어진 날 가운데 · 최대 | 그동안 침상 늘음(이어짐마다 가운데) | b 가 0 으로 돌아온 길: 침상 늘어 · 사람 줄어(죽음 · 떠남) · 끝난 뒤 열흘 안 안 돌아옴 |')
print('|---|---|---|---|---|---|---|')
for k, s in RUNS:
    J = json.load(open(f'{D}/{k}-{ARM}-{s}.obs.json')); c = {x: i for i, x in enumerate(J['cols'])}; V = J['vill']
    P = json.load(open(f'{D}/{k}-{ARM}-{s}.pr.json')); pc = {x: i for i, x in enumerate(P['cols'])}
    by = C.defaultdict(dict)
    for r in J['rows']: by[r[c['vi']]][r[c['d']]] = r
    blk = C.defaultdict(set); bv = {}
    for p in P['rows']:
        if p[0] == 'err': continue
        cb, cf = p[pc['cB']], p[pc['cF']]
        if p[pc['q']] is not None and p[pc['q']] >= 1 and (p[pc['mouth']] or 0) < 1 and cb is not None and cf is not None and cb < cf - 1e-9:
            vi = V.index(p[pc['v']]); blk[vi].add(p[pc['d']]); bv[(vi, p[pc['d']])] = max(0, p[pc['N']] - p[pc['beds']]) if p[pc['beds']] != -1 else 0
    bs = list(bv.values()); sb = sum(bs); sA = sB = sH = 0; cov = 0
    runs = []; grow = []; ret = C.Counter()
    for vi, ds in blk.items():
        R = by[vi]
        for d in ds:
            a30 = sum((R[x][c['walkIn']] or 0) for x in range(d - 30, d) if x in R); sA += a30; cov += (a30 >= bv[(vi, d)])
            sB += sum((R[x][c['born']] or 0) for x in range(d - 30, d) if x in R)
            if d - 30 in R and d in R: sH += max(0, (R[d - 30][c['housing']] or 0) - (R[d][c['housing']] or 0))
        ds = sorted(ds); st = ds[0]; prev = ds[0]
        for d in ds[1:] + [None]:
            if d is not None and d == prev + 1: prev = d; continue
            runs.append(prev - st + 1)
            if st in R and prev in R: grow.append((R[prev][c['housing']] or 0) - (R[st][c['housing']] or 0))
            # 끝난 뒤 열흘 안 b 0?
            e = None
            for x in range(prev + 1, prev + 11):
                if x in R and R[x][c['N1']] <= (R[x][c['housing']] or 0): e = x; break
            if e is None: ret['none'] += 1
            else:
                dh = (R[e][c['housing']] or 0) - (R[prev][c['housing']] or 0); dn = R[prev][c['N1']] - R[e][c['N1']]
                ret['bed' if dh >= dn else 'pop'] += 1
            if d is not None: st = prev = d
    print(f"| {k}{s} | {len(bv):,} · {len(blk)} | {med(bs):.1f} · {q9(bs):.1f} | {sA/max(1,sb):.2f} · {sB/max(1,sb):.2f} · {sH/max(1,sb):.2f} · {100*cov/max(1,len(bv)):.0f} % | {med(runs):.0f} · {max(runs) if runs else 0} | {med(grow):.1f} | {ret['bed']} · {ret['pop']} · {ret['none']} |")

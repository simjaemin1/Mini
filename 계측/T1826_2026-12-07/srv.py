# T1826 서버 겨울 줄 표 — python3 -I srv.py [BASE ARM …]  (마디 관찰기 /tmp/t1826s/<팔>/*.t1826.json 을 잇는다)
import json, sys, glob, math, collections as C, statistics as ST
ARMS = sys.argv[1:] or ['BASE', 'ARM']
def load(a):
    rows, pr, lv, arr, wd, stats = [], [], [], [], [], []
    for f in sorted(glob.glob(f'/tmp/t1826s/{a}/seg-*.t1826.json')):
        J = json.load(open(f)); rows += [r for r in J['rows'] if r[0] != 'err']; pr += [r for r in J['pr'] if r[0] != 'err']; lv += J['lv']; arr += J['arr']; wd += J['wd']; stats.append(J.get('stat'))
        cols, pcols = J['cols'], J['pcols']
    c = {x: i for i, x in enumerate(cols)}; pc = {x: i for i, x in enumerate(pcols)}
    by = C.defaultdict(dict)
    for r in rows: by[r[c['v']]][r[c['d']]] = r
    return c, pc, by, pr, lv, arr, wd, stats
out = {}
for a in ARMS:
    c, pc, by, pr, lv, arr, wd, stats = load(a)
    days = sorted({d for R in by.values() for d in R}); d0, d1 = days[0], days[-1]
    T = C.Counter(); bigd = C.Counter(); mxs = (0, None); dmax = (0, None); overV = C.Counter(); starveVD = 0; noBirth = [0, 0]
    births = C.defaultdict(dict)
    for v, R in by.items():
        ds = sorted(R)
        for i, d in enumerate(ds):
            r = R[d]
            if r[c['starve']] > 0: starveVD += 1
            T['overD'] += r[c['overD']]
            if r[c['overD']] > 0: overV[v] += r[c['overD']]
            if r[c['newB']] is not None: births[v][d] = max(0, r[c['newB']] - r[c['arrIn']])
            if i == 0: continue
            p = R[ds[i - 1]]
            fd = r[c['fdDead']] - p[c['fdDead']]; oth = (r[c['dead']] - p[c['dead']]) - fd; em = r[c['emig']] - p[c['emig']]
            T['fd'] += fd; T['oth'] += oth; T['em'] += em; T['arr'] += r[c['arrIn']]
            if fd > dmax[0]: dmax = (fd, (v, d))
            N = max(1, p[c['N']])
            if em > 0:
                if em / N > mxs[0]: mxs = (em / N, (v, d, em, N))
                if em > N / 10: T['big'] += 1; bigd[(d - d0) // 45] += 1
                T['lvVD'] += 1
                b30 = sum(births[v].get(x, 0) for x in range(d - 30, d))
                noBirth[0] += (b30 == 0); noBirth[1] += 1
    pop0 = sum(R[min(R)][c['N']] for R in by.values() if d0 in R); pop1 = sum(R[d1][c['N']] for R in by.values() if d1 in R)
    born = sum(sum(x.values()) for x in births.values())
    re30 = sum(1 for L in lv if L[5] is not None and L[5] <= 30)
    # 탐침: 상한이 문 날(굶음 · 잘 곳) · 못 먹은 입 > 0 인데 q* = 0
    bound = C.Counter(); stuck = C.Counter()
    for p in pr:
        q = p[pc['q']] or 0; nGo = p[pc['nGo']]; m = p[pc['mouth']]; N = p[pc['N']]; beds = p[pc['beds']]
        if m is not None and math.floor(q + 1e-9) > nGo:
            b = 0 if beds == -1 else max(0, N - beds)
            bound['b' if b >= 1 and (p[pc['gapU']] or 0) < 1 else 'u'] += 1
        if (p[pc['gapU']] or 0) >= 1 and q < 1:
            why = 'nc0' if p[pc['nc']] == 0 else ('c1' if (p[pc['cN']] or 0) >= 1 - 1e-9 else ('g0' if (p[pc['g0']] is None or p[pc['g0']] <= 0) else 'q<1'))
            stuck[why] += 1
    wars = (wd[-1][3] - wd[0][3]) if wd else 0
    cpu = [w[1] for w in wd if w[1] is not None]
    out[a] = dict(span=f'{d0}–{d1}', fd=T['fd'], oth=T['oth'], pop=f'{pop0:,} → {pop1:,}', born=born, em=T['em'], arr=T['arr'], big=T['big'], bigblk=max(bigd.values()) if bigd else 0,
                  mxs=f"{100*mxs[0]:.0f} % ({mxs[1][2]}/{mxs[1][3]} · {mxs[1][0]} 날 {mxs[1][1]})" if mxs[1] else '0', re30=f"{re30}/{len(lv)} ({100*re30/max(1,len(lv)):.0f} %)",
                  nob=f"{100*noBirth[0]/max(1,noBirth[1]):.0f} %", starve=starveVD, bound=f"굶음 {bound['u']} · 잘 곳 {bound['b']}", overD=f"{T['overD']:,} · {len(overV)} 마을 {', '.join(f'{v} {n}' for v, n in overV.most_common(3))}",
                  dmax=f"{dmax[0]} ({dmax[1][0]} 날 {dmax[1][1]})" if dmax[1] else '0', stuck=f"{sum(stuck.values())} (c = 1 {stuck['c1']} · 득 0 {stuck['g0']} · 받는 곳 0 {stuck['nc0']} · q* < 1 {stuck['q<1']})",
                  wars=wars, cpu=f"{ST.median(cpu):.1f}" if cpu else '—')
keys = [('span', '날'), ('fd', '굶어 죽음'), ('oth', '그 밖 죽음'), ('pop', '사람 처음 → 끝'), ('born', '출생(새 몸 − 닿음)'), ('em', '떠남'), ('arr', '닿음'), ('big', '큰 날(마을-날)'), ('bigblk', '큰 날(45날 덩이 최대)'),
        ('mxs', '하루 가장 큰 떠남 몫'), ('re30', '다시 떠남(닿은 뒤 30날 안)'), ('nob', '떠남 앞 30날 출생 0 몫'), ('starve', '굶는 마을-날'), ('bound', '상한이 문 마을-날'), ('overD', '빚 ≥ D 인 채 산 사람-날 · 마을'),
        ('dmax', '마을당 하루 굶어 죽음 최대'), ('stuck', '못 먹은 입 ≥ 1 인데 q* < 1 인 마을-날(까닭)'), ('wars', '전쟁 수(_warSeq 차)'), ('cpu', '하루 CPU 초(가운데)')]
print('| 칸 | ' + ' | '.join(ARMS) + ' |\n|---|' + '---|' * len(ARMS))
for k, n in keys: print(f'| {n} | ' + ' | '.join(str(out[a][k]) for a in ARMS) + ' |')

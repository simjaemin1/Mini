# T1823 표 — python3 -I t23.py <판 폴더> {one|big|after|f116|same <옛 폴더>}
import json, sys, math, collections as C, statistics as ST
D, WHAT = sys.argv[1], sys.argv[2]
RUNS = [('s', '1020'), ('s', '505'), ('b', '1020'), ('b', '505')]
med = lambda xs: ST.median(xs) if xs else float('nan')
def load(k, a, s):
    J = json.load(open(f'{D}/{k}-{a}-{s}.obs.json')); c = {x: i for i, x in enumerate(J['cols'])}
    by = C.defaultdict(dict)
    for r in J['rows']: by[r[c['vi']]][r[c['d']]] = r
    try: P = json.load(open(f'{D}/{k}-{a}-{s}.pr.json'))
    except Exception: P = None
    return J, c, by, P
def prmap(P):
    if not P: return {}, {}
    pc = {x: i for i, x in enumerate(P['cols'])}; m = {}
    for r in P['rows']:
        if r[0] == 'err': continue
        m[(r[pc['v']], r[pc['d']])] = r
    return pc, m
GD = lambda r, c: r[c['FE']] / max(1, r[c['N1']] * r[c['U']])
if WHAT == 'same':   # 탐침 판이 옛 판과 같은 세계인가(굶어 죽음 · 떠난 사람 목록)
    O = sys.argv[3]
    for a in ('na', 'ga', 'base'):
        for k, s in RUNS:
            try: A = json.load(open(f'{D}/{k}-{a}-{s}.obs.json')); B = json.load(open(f'{O}/{k}-{a}-{s}.obs.json'))
            except Exception: continue
            print(a, k, s, 'deaths', A['deaths'] == B['deaths'], len(A['deaths']), 'leavers', A['leavers'] == B['leavers'], len(A['leavers']))
if WHAT == 'one':   # 표 1 — 안 떠나고 죽는 마을
    PICK = [('na', 's', '1020', '농촌10'), ('ga', 's', '1020', '농촌10'), ('na', 's', '505', '농촌7'), ('na', 's', '505', '농촌19'), ('ga', 'b', '1020', '농촌11')]
    for a, k, s, vn in PICK:
        try: J, c, by, P = load(k, a, s)
        except Exception as e: print('없음', a, k, s, e); continue
        pc, pm = prmap(P); vi = J['vill'].index(vn); ds = sorted(x[0] for x in J['deaths'] if x[1] == vi)
        if not ds: print(f'\n### {a} {k}{s} {vn} — 굶어 죽음 0'); continue
        print(f'\n### {a} {k}{s} {vn} — 굶어 죽음 {len(ds)}(날 {ds[0]}–{ds[-1]})\n')
        print('| 날 | N | 곳간 날치 | c(N) · cF · cB | 후보 | q* | g0 | 가장 나은 곳 들은 몫 · t | 가장 가까운 t | 빚 가운데 · 최대 / D | 빚 가장 작은 이 MB − MC (MB · MC) | 못 먹은 입 meal · share | nGo | 실제 떠남 | 죽음 |\n|' + '---|' * 15)
        dd = C.Counter(x[0] for x in J['deaths'] if x[1] == vi)
        for d in range(ds[0] - 30, ds[-1] + 1):
            r = by[vi].get(d)
            if r is None: continue
            if d % 3 and d not in dd and d != ds[0] - 1: continue
            p = pm.get((vn, d))
            f = lambda k_: p[pc[k_]] if p else None
            fmt = lambda x, n=2: '—' if x is None else (f'{x:.{n}f}' if isinstance(x, float) else str(x))
            print(f"| {d} | {r[c['N0']]} | {GD(r, c):.1f} | {fmt(f('cN'))} · {fmt(f('cF'))} · {fmt(f('cB'))} | {fmt(f('nc'))} | {fmt(f('q'))} | {fmt(f('g0'), 3)} | {fmt(f('bestC'))} · {fmt(f('bestT'), 1)} | {fmt(f('tmin'), 1)} | {fmt(f('dmed'), 1)} · {fmt(f('dmax'), 1)} / {fmt(f('D'), 0)} | {fmt(f('g'), 3)} ({fmt(f('mb'), 2)} · {fmt(f('mc'), 2)}) | {fmt(f('mouth'), 1)} · {fmt(f('shareM'), 1)} | {fmt(f('nGo'))} | {r[c['walkOut']] or 0} | {dd.get(d, 0)} |")
if WHAT == 'big':   # 표 2 — 큰 날
    print('| 팔 · 판 | 큰 날 | 그날 떠난 몫 가운데 | 못 먹은 입 몫 가운데(meal 읽기 · ㉯ 만) | 떠난 ÷ 못 먹은 입 가운데 · 사분위 | share 입 몫 가운데 | 곳간 0 된 지 며칠째 가운데 · 0 날 몫 | 떠남이 이어진 날 가운데 | 받는 곳 그날 c 가운데 · c < 1 몫 |\n|' + '---|' * 9)
    for a in ('base', 'na'):
        for k, s in RUNS:
            J, c, by, P = load(k, a, s); pc, pm = prmap(P); V = J['vill']
            LV = C.defaultdict(list)
            for L in J['leavers']: LV[(L[1], L[0])].append(L[2])
            sh, ms, rt, sm, g0d, run, dc = [], [], [], [], [], [], []; nb = 0; zero0 = 0
            for vi, R in by.items():
                for d, r in R.items():
                    w = r[c['walkOut']] or 0; N = r[c['N0']]
                    if not (w > 0 and w > N / 10): continue
                    nb += 1; sh.append(w / N); p = pm.get((V[vi], d))
                    if p and p[pc['mouth']] is not None: ms.append(p[pc['mouth']] / N); rt.append(w / max(1e-9, p[pc['mouth']]))
                    if p: sm.append(p[pc['shareM']] / N)
                    z = 0; x = d
                    while x in R and GD(R[x], c) < 0.05: z += 1; x -= 1
                    g0d.append(z); zero0 += (z == 0)
                    n = 0; x = d
                    while x in R and (R[x][c['walkOut']] or 0) > 0: n += 1; x -= 1
                    run.append(n)
                    for u in LV[(vi, d)]:
                        ru = by[u].get(d)
                        if ru and ru[c['cN']] is not None: dc.append(ru[c['cN']])
            qs = lambda xs: (f'{med(xs):.2f} ({sorted(xs)[len(xs)//4]:.2f} ~ {sorted(xs)[3*len(xs)//4]:.2f})' if xs else '—')
            print(f"| {a} {k}{s} | {nb} | {100*med(sh):.0f} % | {('—' if not ms else f'{100*med(ms):.0f} %')} | {qs(rt)} | {('—' if not sm else f'{100*med(sm):.0f} %')} | {med(g0d):.0f} · {100*zero0/max(1,nb):.0f} % | {med(run):.0f} | {med(dc):.3f} · {100*sum(1 for x in dc if x < 1-1e-6)/max(1,len(dc)):.0f} % |")
if WHAT == 'after':   # 표 3 — 닿은 뒤
    print('| 팔 · 판 | 닿은 사람 | 닿은 뒤 30날 안 굶어 죽음(나이 맞춤 어림) | 판 전체 굶어 죽음 | 닿음 물결 마을-날 | 닿은 곳이 열흘 안 c < 1 이 된 몫(닿은 사람) |\n|---|---|---|---|---|---|')
    for a in ('base', 'na'):
        for k, s in RUNS:
            J, c, by, P = load(k, a, s)
            Lk = {}
            for L in J['leavers']: Lk.setdefault((L[0], L[1], L[2]), []).append(L[3])
            DV = C.defaultdict(list)
            for x in J['deaths']: DV[x[1]].append(x)
            hit = 0; tot = len(J['arr']); cl = 0; allD = 0; LU = C.defaultdict(list)
            for L in J['leavers']: LU[L[2]].append(L)
            for A in J['arr']:
                da, u = A[0], A[1]
                if any((by[u].get(x) and by[u][x][c['cN']] is not None and by[u][x][c['cN']] < 1 - 1e-6) for x in range(da, da + 11)): cl += 1
            for u, Ds in DV.items():   # 그 마을에서 굶어 죽은 사람 가운데 그 마을로 떠나온 사람과 나이가 맞는(닿은 뒤 30날 안) 수 — 한 사람에 한 죽음
                usedL = set()
                for x in Ds:
                    if x[3] is None: continue
                    for L in LU[u]:
                        da = L[0] + math.ceil(L[6] or 0)
                        if id(L) in usedL or not (da <= x[0] <= da + 30) or L[3] is None: continue
                        if abs(x[3] - (L[3] + (x[0] - da) / 365)) < 0.01: usedL.add(id(L)); hit += 1; break
            for u, L in DV.items(): allD += len(L)
            wave = sum(1 for R in by.values() for r in R.values() if (r[c['walkIn']] or 0) > 0 and (r[c['walkIn']] or 0) >= r[c['N0']] / 10)
            print(f"| {a} {k}{s} | {tot:,} | {hit} | {allD} | {wave} | {100*cl/max(1,tot):.0f} % |")
if WHAT == 'f116':   # 덧붙임 — 판정 116
    print('| 팔 · 판 | 떠남 마을-날 | 그 가운데 cB < cF | 못 먹은 입 0 인데 q* ≥ 1 인 마을-날(㉯ 막힘) | 그 가운데 cB < cF | 침상 = 무한 줄 몫 · 침상 ÷ N 가운데 |\n|---|---|---|---|---|---|')
    for a in ('base', 'na'):
        for k, s in RUNS:
            J, c, by, P = load(k, a, s); pc, pm = prmap(P); V = J['vill']
            lv = bb = blk = blkB = inf = 0; br = []
            for (vn, d), p in pm.items():
                vi = V.index(vn) if vn in V else None
                r = by[vi].get(d) if vi is not None else None
                if r is None: continue
                cb, cf = p[pc['cB']], p[pc['cF']]; b = p[pc['beds']]
                if b == -1: inf += 1
                else: br.append(b / max(1, p[pc['N']]))
                if (r[c['walkOut']] or 0) > 0:
                    lv += 1; bb += (cb is not None and cf is not None and cb < cf - 1e-9)
                if a == 'na' and p[pc['q']] is not None and p[pc['q']] >= 1 and (p[pc['mouth']] or 0) < 1:
                    blk += 1; blkB += (cb is not None and cf is not None and cb < cf - 1e-9)
            n = len(pm)
            print(f"| {a} {k}{s} | {lv} | {bb} ({100*bb/max(1,lv):.0f} %) | {blk if a == 'na' else '—'} | {blkB if a == 'na' else '—'} | {100*inf/max(1,n):.0f} % · {med(br):.2f} |")

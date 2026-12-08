# T1834 표 나 · 잘 곳만 떠난 사람이 닿은 곳(= T1833 ga.py · 팔 A=env · D /tmp/t1834r)
# T1833 표 가 — ㉱(la): 잘 곳만 모자라 떠난 사람의 길 — python3 -I ga.py   (T1826 판 JSON · /tmp/t1826r)
import json, collections as C, statistics as ST
import os; ARM = os.environ.get('A', 'na'); D = '/tmp/t1834r'; RUNS = [('s', '1020'), ('s', '505'), ('b', '1020'), ('b', '505')]
med = lambda xs: ST.median(xs) if xs else float('nan')
f2 = lambda x: '—' if x != x else f'{x:.2f}'
GD = lambda r, c: r[c['FE']] / max(1, r[c['N1']] * r[c['U']])
FED = lambda r, c: max(0.0, 1 - (r[c['fdS']] or 0) / max(1e-9, r[c['N1']] * r[c['U']]))
print('| 판 · 받는 곳 | 잘 곳만 닿은 사람(모든 닿음) | 떠나온 마을 수 · 같은 열흘 안 온 마을 수(가운데) | 떠날 때 읽은 몫(가운데) · 들은 줄 나이 | 떠난 날 받는 곳 c(N+1) · cF · cB | 닿은 날 c(N) · 실제 먹은 몫 · 곳간 날 | 닿고 열흘 뒤 c(N) · 실제 먹은 몫 · 곳간 날 | 사람 닿기 앞 → 30날 뒤 | 30날 안 굶어 죽음 닿은 / 본디(어림) | ⓐ+ⓒ 읽은 − 떠난 날 · ⓑ 떠난 날 − 열흘 뒤 · ⓓ 실제 − 식(열흘 뒤) |')
print('|' + '---|' * 10)
for k, s in RUNS:
    J = json.load(open(f'{D}/{k}-{ARM}-{s}.obs.json')); c = {x: i for i, x in enumerate(J['cols'])}; V = J['vill']
    P = json.load(open(f'{D}/{k}-{ARM}-{s}.pr.json')); pc = {x: i for i, x in enumerate(P['cols'])}
    pm = {(p[pc['v']], p[pc['d']]): p for p in P['rows'] if p[0] != 'err'}
    by = C.defaultdict(dict)
    for r in J['rows']: by[r[c['vi']]][r[c['d']]] = r
    def why(vi, d):
        p = pm.get((V[vi], d))
        if not p: return '?'
        N = p[pc['N']]; beds = p[pc['beds']]; b = 0 if beds == -1 else min(N, max(0, N - beds)); m = p[pc['mouth']] or 0
        u = (m - b) / (1 - b / N) if b < N else m
        return 'b' if (b >= 1 and u < 1) else ('u' if b < 1 else 'ub')
    A = C.defaultdict(list); allA = C.Counter()
    for a in J['arr']:
        da, u, exp, frm, d0, hd = a; allA[u] += 1
        A[u].append(dict(da=da, exp=exp, frm=frm, d0=d0, hd=hd, why=why(frm, d0)))
    bedA = {u: [x for x in L if x['why'] == 'b'] for u, L in A.items()}
    top = sorted(bedA, key=lambda u: -len(bedA[u]))[:5]
    for u in top:
        L = bedA[u]; R = by[u]
        if not L: continue
        frms = {x['frm'] for x in L}
        same10 = [len({y['frm'] for y in A[u] if abs(y['da'] - x['da']) <= 5}) for x in L]
        ex = [x['exp'] for x in L if x['exp'] is not None]; age = [x['d0'] - x['hd'] for x in L if x['hd'] >= 0]
        g = lambda d, key: R[d][c[key]] if d in R and R[d][c[key]] is not None else float('nan')
        cl = [min(g(x['d0'], 'cFN1'), g(x['d0'], 'cBN1')) for x in L]; cfl = [g(x['d0'], 'cFN1') for x in L]; cbl = [g(x['d0'], 'cBN1') for x in L]
        ca = [g(x['da'], 'cN') for x in L]; fa = [FED(R[x['da']], c) for x in L if x['da'] in R]; ga = [GD(R[x['da']], c) for x in L if x['da'] in R]
        c10 = [g(x['da'] + 10, 'cN') for x in L]; f10 = [FED(R[x['da'] + 10], c) for x in L if x['da'] + 10 in R]; g10 = [GD(R[x['da'] + 10], c) for x in L if x['da'] + 10 in R]
        d1 = min(x['da'] for x in L); d2 = max(x['da'] for x in L)
        n0 = R[d1 - 1][c['N1']] if d1 - 1 in R else R[d1][c['N0']]; n1 = R[min(max(R), d2 + 30)][c['N1']]
        # 굶어 죽음 30날 안: 닿은 사람(나이 맞춤) / 그 밖
        LU = [Lv for Lv in J['leavers'] if Lv[2] == u]
        deaths = [x for x in J['deaths'] if x[1] == u and d1 <= x[0] <= d2 + 30]; used = set(); hit = 0
        for x in deaths:
            for Lv in LU:
                da_ = Lv[0] + (Lv[6] or 1)
                if id(Lv) in used or not (da_ <= x[0] <= da_ + 30) or x[3] is None: continue
                if abs(x[3] - (Lv[3] + (x[0] - da_) / 365)) < 0.01: used.add(id(Lv)); hit += 1; break
        A1 = med([e - l for e, l in zip([x['exp'] for x in L], cl) if e is not None and l == l]); B1 = med([l - t for l, t in zip(cl, c10) if l == l and t == t]); D1 = med([f - t for f, t in zip(f10, c10) if t == t])
        print(f"| {k}{s} {V[u]} | {len(L)} ({allA[u]}) | {len(frms)} · {med(same10):.0f} | {f2(med(ex))} · {med(age):.0f}날 | {f2(med(cl))} · {f2(med(cfl))} · {f2(med(cbl))} | {f2(med(ca))} · {f2(med(fa))} · {med(ga):.1f} | {f2(med(c10))} · {f2(med(f10))} · {med(g10):.1f} | {n0} → {n1} | {hit} / {len(deaths) - hit} | {f2(A1)} · {f2(B1)} · {f2(D1)} |")

# T1819 표 1 — 큰 날 마을-날(집) · 닿음 물결 마을-날(받는 곳)의 실제 한 사람 몫 ÷ 모형 a · python3 -I t1.py <판 폴더> <팔…>
#   집: k = 1 · N 의 10 % · 50 % 명을 지금 식량 일꾼 몫에 비례해 뺀 ⓚ₂ 식량 칸 `_capOf` 의 줄어듦 ÷ (모형 단위 k × a) — a = 모형의 일꾼 한 사람 거둠(Ⓑ EMA · 하루치 단위 `mA`)
#        같은 줄어듦 ÷ (k × 칸 평균 cap0 ÷ cntF) = β(평균 몫 대비 한 사람 몫 · 같은 칸 안에서)
#   받는 곳: 그날 닿은 수 m · 닿은 사람을 지금 몫에 비례해 뺀 칸 줄어듦 ÷ (m × a) · 빈 자리에 1 명 더한 칸 늘어남 ÷ a
import json, sys, collections as C, statistics as ST
D = sys.argv[1]; ARMS = sys.argv[2:] or ['base']
med = lambda xs: ST.median(xs) if xs else float('nan')
q = lambda xs, p: sorted(xs)[min(len(xs) - 1, int(p * len(xs)))] if xs else float('nan')
f = lambda x, n=2: '—' if x is None or x != x else f'{x:.{n}f}'
HOME, DEST = [], []
for a in ARMS:
    for k in ('s', 'b'):
        for s in ('1020', '505'):
            J = json.load(open(f'{D}/{k}-{a}-{s}.obs.json')); c = {x: i for i, x in enumerate(J['cols'])}
            R = {(r[c['d']], r[c['vi']]): r for r in J['rows']}; CP = {(x[0], x[1]): x for x in J['cap']}
            LJ = C.defaultdict(lambda: [0, 0])
            for L in J['leavers']: LJ[(L[0], L[1])][1] += 1; LJ[(L[0], L[1])][0] += L[5] in ('farmer', 'fisher', 'hunter', 'forager')
            for key, r in R.items():
                x = CP.get(key); U = r[c['U']]; A = r[c['mA']]
                if not x or not A or A <= 0 or not x[2]: continue
                N = r[c['N0']]; w = r[c['walkOut']] or 0; inn = r[c['walkIn']] or 0
                avg = x[4] / x[2] / U if x[4] else 0   # 칸 평균(하루치 / 모형 일꾼)
                def rat(p, base): return (p[1] / U) / (p[0] * base) if p[0] and p[0] > 0 and base and base > 0 else None
                if w > 0 and w > N / 10:
                    HOME.append(dict(tag=f'{k}{s} {a}', v=J['vill'][key[1]], d=key[0], N=N, cntF=x[2], free=x[3], a=A, FH=r[c['mFH']] / max(1, N), Imp=r[c['mImp']], c=r[c['cN']], q=r[c['q1641']], w=w,
                                     r1=rat(x[5], A), r10=rat(x[6], A), r50=rat(x[7], A), b1=rat(x[5], avg), avgA=(avg / A if avg else None), lj=LJ[key]))
                if inn > 0 and inn >= N / 10:
                    DEST.append(dict(tag=f'{k}{s} {a}', v=J['vill'][key[1]], d=key[0], N=N, free=x[3], a=A, m=inn, rm=rat(x[9], A), rp1=rat(x[8], A), bm=rat(x[9], avg), aF=x[10], nA=x[11]))
print(f'\n## 표 1 — 팔 {", ".join(ARMS)}\n')
print('### 집(큰 날 마을-날 전부 · 떠남 > N ÷ 10)\n\n| 마을-날 | 한 사람 몫 ÷ a: k = 1 · N 10 % · N 50 %(가운데 · 사분위) | 칸 평균 ÷ a | β = 한 사람 몫 ÷ 칸 평균(k = 1) | 걸어 나간 사람의 식량 일 몫 |\n|---|---|---|---|---|')
for nm, L in (('네 판 다', HOME),) + tuple((t, [h for h in HOME if h['tag'] == t]) for t in sorted({h['tag'] for h in HOME})):
    if not L: continue
    g = lambda k_: [h[k_] for h in L if h[k_] is not None]
    lj = sum(h['lj'][0] for h in L), sum(h['lj'][1] for h in L)
    print(f"| {nm} {len(L)} | {f(med(g('r1')))}({f(q(g('r1'), .25))} ~ {f(q(g('r1'), .75))}) · {f(med(g('r10')))} · {f(med(g('r50')))} | {f(med(g('avgA')))} | {f(med(g('b1')))} | {100 * lj[0] / max(1, lj[1]):.0f} % ({lj[1]:,}명) |")
print('\n### 받는 곳(닿음 물결 마을-날 · 닿음 ≥ N ÷ 10)\n\n| 마을-날 | 닿은 m 명이 더한 몫 ÷ (m × a) 가운데(사분위) | 빈 자리 1 명 ÷ a | β(닿은 m) | 닿은 사람이 잡은 식량 일 몫 |\n|---|---|---|---|---|')
for nm, L in (('네 판 다', DEST),) + tuple((t, [h for h in DEST if h['tag'] == t]) for t in sorted({h['tag'] for h in DEST})):
    if not L: continue
    g = lambda k_: [h[k_] for h in L if h[k_] is not None]
    print(f"| {nm} {len(L)} | {f(med(g('rm')))}({f(q(g('rm'), .25))} ~ {f(q(g('rm'), .75))}) | {f(med(g('rp1')))} | {f(med(g('bm')))} | {100 * sum(h['aF'] for h in L) / max(1, sum(h['nA'] for h in L)):.0f} % |")
print('\n### 집 — 떠난 사람 많은 위 스물\n\n| 판 | 마을 | 날 | 떠남 / N | cntF · 빈 자리 | a | F÷(H N) | Imp | c(N) | q* | k=1 · 10 % · 50 % ÷ a | 식량 일 |\n|---|---|---|---|---|---|---|---|---|---|---|---|')
for h in sorted(HOME, key=lambda h: -h['w'])[:20]:
    print(f"| {h['tag']} | {h['v']} | {h['d']} | {h['w']} / {h['N']} | {h['cntF']:.1f} · {h['free']:.1f} | {h['a']:.3f} | {f(h['FH'])} | {f(h['Imp'])} | {f(h['c'], 3)} | {f(h['q'], 1)} | {f(h['r1'])} · {f(h['r10'])} · {f(h['r50'])} | {h['lj'][0]}/{h['lj'][1]} |")
print('\n### 받는 곳 — 닿은 사람 많은 위 스물\n\n| 판 | 마을 | 날 | 닿음 / N | 빈 자리 | a | m 명 ÷ (m a) | 1 명 ÷ a | 잡은 식량 일 |\n|---|---|---|---|---|---|---|---|---|')
for h in sorted(DEST, key=lambda h: -h['m'])[:20]:
    print(f"| {h['tag']} | {h['v']} | {h['d']} | {h['m']} / {h['N']} | {h['free']:.1f} | {h['a']:.3f} | {f(h['rm'])} | {f(h['rp1'])} | {h['aF']}/{h['nA']} |")

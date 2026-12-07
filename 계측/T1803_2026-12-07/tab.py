# T1798 표 — python3 -I tab.py [s|b|walk|top|all]
import json, os, sys, collections as C, statistics as ST
D = '/tmp/t1803'; S = ('1020', '505')
SA = ['off', 'k2', 'L', 'Lk2', 'LkP']; BA = ['Lk2', 'LkP', 'Bk2']
FB = {'1020': '/tmp/t1769/f-base-1020.obs.json', '505': '/tmp/t1759/f-off-505.obs.json'}
NAME = {'off': 'ⓡ 끔', 'k2': '+ ⓚ₂', 'L': '+ T1641', 'Lk2': '+ T1641 + ⓚ₂', 'LkP': '+ T1641 + ⓚ₂ + P=칸(계측)', 'Bk2': 'Ⓑ + ⓚ₂'}
_c = {}
def L(f):
    if f in _c: return _c[f]
    J = json.load(open(f)); c = {x: i for i, x in enumerate(J['cols'])}; _c[f] = (J, c); return J, c
def q(xs, p):
    xs = sorted(xs); return xs[min(len(xs) - 1, int(p * len(xs)))] if xs else float('nan')
def nm(J, i): v = J['vill'][i]; return v['name'] if isinstance(v, dict) else v
def blocks(J, c, d0, d1, step=100):
    out = []; a = d0
    while a <= d1: out.append((a, min(d1, a + step - 1))); a += step
    return out
def stat(J, c, a, b):
    R = [r for r in J['rows'] if a <= r[c['d']] <= b]
    wk = 'walkOut' in c
    births = sum(r[c['born']] for r in R)
    deaths = sum(1 for x in J['deaths'] if a <= x[0] <= b)
    stv = sum(1 for r in R if (r[c['starveN']] or 0) > 0)
    out = [r[c['walkOut']] or 0 for r in R] if wk else [0] * len(R)
    big = sum(1 for r, o in zip(R, out) if o > 0 and o > r[c['N0']] / 10)
    mx = max(out) if out else 0
    qd = sum((r[c['q1641']] or 0) for r in R if r[c['q1641']] == r[c['q1641']])
    lastd = max(r[c['d']] for r in R); pop = sum(r[c['N1']] for r in R if r[c['d']] == lastd)
    alive = {r[c['vi']] for r in R if r[c['d']] == lastd and r[c['N1']] > 0}
    empty = len(J['vill']) - len(alive)
    gd = [r[c['FE']] / max(1, r[c['N1']]) for r in R if r[c['FE']] is not None]
    jm = sum(r[c['jobMv']] or 0 for r in R) if 'jobMv' in c else None
    f2n = sum(r[c['jobF2N']] or 0 for r in R) if 'jobF2N' in c else None
    jmd = sum(1 for r in R if (r[c['jobF2N']] or 0) > 0) if 'jobF2N' in c else None
    return dict(pop=pop, births=births, deaths=deaths, stv=stv, out=sum(out), big=big, mx=mx, q=qd, empty=empty, gq=q(gd, 0.25), jm=jm, f2n=f2n, jmd=jmd)
def tab(kind):
    arms = SA if kind == 's' else BA
    print(f"\n## {'ⓡ 뜬 세계(날 800 저장본) 365날' if kind == 's' else 'ⓕ 부팅 800날'} · 100날 덩이\n")
    print('| 팔 · 시드 | 날 | 끝 사람 | 출생 | 굶어 죽음 | 굶는 마을-날 | 떠남(걸음) | 큰 날(>1/10) | 하루 최대 | q* 합 | 빈 마을 | 곳간 날 하위 사분위 | 직업 바꿈 · 식량→밖(마을-날) |')
    print('|---|---|---|---|---|---|---|---|---|---|---|---|---|')
    for a in arms:
        for s in S:
            f = f'{D}/{kind}-{a}-{s}.obs.json'
            if not os.path.exists(f): print(f'| {NAME[a]} {s} | (안 돎) |' + ' |' * 11); continue
            J, c = L(f); ds = [r[c['d']] for r in J['rows']]; d0, d1 = min(ds), max(ds)
            for (x, y) in blocks(J, c, d0, d1):
                t = stat(J, c, x, y)
                print(f"| {NAME[a]} {s} | {x}–{y} | {t['pop']:,} | {t['births']:,} | {t['deaths']} | {t['stv']} | {t['out']:,} | {t['big']} | {t['mx']} | {t['q']:.0f} | {t['empty']} | {t['gq']:.1f} | {t['jm']:,} · {t['f2n']:,} ({t['jmd']}) |")
            if kind == 'b':
                JB, cb = L(FB[s]); pb = sum(r[cb['N0']] for r in JB['rows'] if r[cb['d']] == 800); p = sum(r[c['N0']] for r in J['rows'] if r[c['d']] == 800)
                print(f'| {NAME[a]} {s} 날 800 ÷ 만충 바탕 | | {p:,} ÷ {pb:,} = **{100 * p / pb:.0f} %** |' + ' |' * 10)
def walk():
    print('\n## T1641 팔 — 떠남 마을-날의 앞 30날 출생 · 떠난 나이\n')
    print('| 팔 · 시드 | 떠남 마을-날 | 앞 30날 출생 0 · 1–2 · 3+ (%) | 떠난 사람 | 나이 중앙값 · 사분위 | 빚 > 0 몫 | 식량 일꾼 몫 |')
    print('|---|---|---|---|---|---|---|')
    for k in ('s', 'b'):
        for a in (SA if k == 's' else BA):
            if 'L' not in a and 'B' not in a: continue
            for s in S:
                f = f'{D}/{k}-{a}-{s}.obs.json'
                if not os.path.exists(f): continue
                J, c = L(f); bv = C.defaultdict(dict)
                for r in J['rows']: bv[r[c['vi']]][r[c['d']]] = r[c['born']]
                hist = [0, 0, 0]; n = 0
                for r in J['rows']:
                    if (r[c['walkOut']] or 0) <= 0: continue
                    d, v = r[c['d']], r[c['vi']]; b = sum(bv[v].get(x, 0) for x in range(d - 30, d)); n += 1
                    hist[0 if b == 0 else 1 if b <= 2 else 2] += 1
                Lv = J.get('leavers', []); ages = [x[3] for x in Lv if x[3] is not None]
                fj = sum(1 for x in Lv if x[5] in ('farmer', 'fisher', 'hunter', 'forager'))
                pct = ' · '.join(f'{100 * h / n:.0f}' for h in hist) if n else '—'
                aq = f'{ST.median(ages):.1f} · {q(ages, .25):.1f}–{q(ages, .75):.1f}' if ages else '—'
                print(f"| {k}-{NAME[a]} {s} | {n} | {pct} | {len(Lv):,} | {aq} | {100 * sum(1 for x in Lv if (x[4] or 0) > 0) / max(1, len(Lv)):.0f} % | {100 * fj / max(1, len(Lv)):.0f} % |")
def top():
    print('\n## T1641 팔 — 한 100날 덩이에 출생 · 떠남이 함께 큰 마을 위 다섯\n')
    print('| 팔 · 시드 · 날 | 마을 | 출생 | 떠남 | 사람(덩이 끝) | 곳간 날 중앙값 | 떠난 날 미는 쪽: 침상 cB 가 낮음 · 식량 cF 가 낮음 · 둘 다 1 (날 수) |')
    print('|---|---|---|---|---|---|---|')
    for k in ('s', 'b'):
        for a in (SA if k == 's' else BA):
            if 'L' not in a and 'B' not in a: continue
            for s in S:
                f = f'{D}/{k}-{a}-{s}.obs.json'
                if not os.path.exists(f): continue
                J, c = L(f); ds = [r[c['d']] for r in J['rows']]
                agg = C.defaultdict(lambda: [0, 0, 0, [], 0, 0, 0])
                for r in J['rows']:
                    blk = (r[c['d']] - min(ds)) // 100; g = agg[(blk, r[c['vi']])]
                    g[0] += r[c['born']]; g[1] += r[c['walkOut']] or 0; g[2] = r[c['N1']]
                    g[3].append(r[c['FE']] / max(1, r[c['N1']]) if r[c['FE']] is not None else 0)
                    if (r[c['walkOut']] or 0) > 0:   # 떠난 날: 그날 앞 사람 N0 의 식량 몫 cF · 침상 몫 cB(오늘 거둠 + 오늘 든 들여옴 — 식의 Imp 는 EMA 라 근사)
                        N = max(1, r[c['N0']]); H = r[c['H']] or 30
                        cf = min(1, ((r[c['FE']] or 0) / H + (r[c['prodFE']] or 0) + (r[c['impFE']] or 0)) / N)
                        bd = r[c['beds']] if (r[c['beds']] is not None and r[c['beds']] == r[c['beds']]) else r[c['housing']]
                        cb = min(1, (bd or 0) / N)
                        if cb < cf - 1e-9: g[4] += 1
                        elif cf < cb - 1e-9: g[5] += 1
                        else: g[6] += 1
                cand = sorted(agg.items(), key=lambda kv: -min(kv[1][0], kv[1][1]))[:5]
                for (blk, v), g in cand:
                    if min(g[0], g[1]) <= 0: continue
                    print(f"| {k}-{NAME[a]} {s} · 덩이 {blk + 1} | {nm(J, v)} | {g[0]} | {g[1]} | {g[2]} | {ST.median(g[3]):.0f} | {g[4]} · {g[5]} · {g[6]} |")
w = sys.argv[1] if len(sys.argv) > 1 else 'all'
if w in ('s', 'all'): tab('s')
if w in ('b', 'all'): tab('b')
if w in ('walk', 'all'): walk()
if w in ('top', 'all'): top()

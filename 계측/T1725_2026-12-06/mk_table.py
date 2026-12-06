# T1725 표 — ⓕ ⓝ(끔 · /tmp/t1725 · 없으면 /tmp/t1720) · ⓠ ⓡ(켬 · /tmp/t1725) 400날 → /tmp/t1725/표.md
import json, os, sys, statistics as st, collections as C
D = sys.argv[1] if len(sys.argv) > 1 else '/tmp/t1725'
SRC = [('ⓕ', 'f', '끔'), ('ⓠ', 'q', 'ⓕ + `T1725_WOOD_NEED=1`'), ('ⓝ', 'n', '`T1152_MARKET=1 T1152_ONLY=cal T1152_POOL=1 T1545_JOB_SCALE=1`'), ('ⓡ', 'r', 'ⓝ + `T1725_WOOD_NEED=1`')]
def src(f):
    for d in (D, '/tmp/t1720'):
        if os.path.exists(f'{d}/{f}_raw.json'): return f'{d}/{f}_raw.json'
SRC = [x for x in SRC if src(x[1])]
R = {k: json.load(open(src(f))) for k, f, _ in SRC}
out = []; P = out.append
def q(a, p):
    a = sorted(x for x in a if x is not None); n = len(a)
    return a[min(n - 1, int(p * (n - 1) + .5))] if n else None
def f3(x): return '—' if x is None else (f'{x:,.0f}' if abs(x) >= 100 else f'{x:.3g}')
def pct(a, b): return f'{100 * a / b:.1f} %' if b else '—'
# wl: d vi N felled fuelWood houseWood consWood subsDraw decay ship stock births birthsLJ emigTot deadTot fdDeadTot housing cold fuelCov gated t1306R lj fuelNeed natDeadTot dP t1297Gate
I = {n: i for i, n in enumerate('d vi N felled fuelWood houseWood consWood subsDraw decay ship stock births birthsLJ emigTot deadTot fdDeadTot housing cold fuelCov gated t1306R lj fuelNeed natDeadTot dP t1297Gate crewWood woodTerms'.split())}
P('# T1725 표 — 시드 1020 × 400날 · 판틀 T1720 그대로(`T1297_BIRTH_FOOD=1 T1306_BIRTH_GRADE=1 T1452_SHADOW=1`)\n')
for k, f, d in SRC: P(f'- {k} {d}')
SUM = {}
for k in R:
    W = R[k]['wl']; VD = R[k]['vd']
    last = max(r[0] for r in W)
    byd = C.defaultdict(list)
    for r in W: byd[r[0]].append(r)
    fe = {(r[0], r[1]): r[3] for r in VD}
    # 누계 칸은 마을-날 차로
    byv = C.defaultdict(list)
    for r in W: byv[r[1]].append(r)
    inc = C.defaultdict(lambda: C.Counter())   # d → 그날 증가(떠남 · 죽음 · 굶음 · 자연)
    for vv, rs in byv.items():
        rs.sort(key=lambda r: r[0]); prev = None
        for r in rs:
            if prev is not None:
                inc[r[0]]['emig'] += r[I['emigTot']] - prev[I['emigTot']]
                inc[r[0]]['dead'] += r[I['deadTot']] - prev[I['deadTot']]
                inc[r[0]]['fd'] += r[I['fdDeadTot']] - prev[I['fdDeadTot']]
                inc[r[0]]['nat'] += r[I['natDeadTot']] - prev[I['natDeadTot']]
            else:
                inc[r[0]]['emig'] += r[I['emigTot']]; inc[r[0]]['dead'] += r[I['deadTot']]; inc[r[0]]['fd'] += r[I['fdDeadTot']]; inc[r[0]]['nat'] += r[I['natDeadTot']]
            prev = r
    SUM[k] = dict(W=W, byd=byd, inc=inc, last=last, fe=fe)
P(f'\n(판 끝 날: ' + ' · '.join(f'{k} {SUM[k]["last"]}' for k in SUM) + ')')
P('\n## 표 1 — 50날 줄(흐름 = 그 앞 50날 합 · 칸 = 그날)\n')
cols = ['인구', '출생', '굶어 죽음', '자연 죽음', '식 죽음(dP<0)', '떠남', '굶는 마을-날', '세계 곳간 날치', '곳간 아래 사분위', '나무꾼 평균 합', '집 합', '빈 잠자리', '땔감 모자란 마을-날', '추위 > 0 마을-날', '먹을 것 문 깎음 마을-날', '집 문 막힘 마을-날', '빈 마을']
P('| 팔 · 날 | ' + ' | '.join(cols) + ' |'); P('|---|' + '---|' * len(cols))
ROWS = {}
for k in SUM:
    S = SUM[k]; byd = S['byd']; inc = S['inc']
    for X in (50, 100, 150, 200, 250, 300, 350, 400):
        if X > S['last']: continue
        rows = byd[X]; win = [r for d in range(X - 49, X + 1) for r in byd.get(d, [])]
        pop = sum(r[2] for r in rows)
        b = sum(r[I['births']] for r in win)
        fd = sum(inc[d]['fd'] for d in range(X - 49, X + 1)); nat = sum(inc[d]['nat'] for d in range(X - 49, X + 1)); dd = sum(inc[d]['dead'] for d in range(X - 49, X + 1)); em = sum(inc[d]['emig'] for d in range(X - 49, X + 1))
        stv = sum(1 for r in win if r[2] > 0 and S['fe'].get((r[0], r[1]), 1e9) < r[2])
        fes = [S['fe'].get((r[0], r[1])) for r in rows]
        wsd = sum(x or 0 for x in fes) / max(1, pop)
        lq = q([S['fe'][(r[0], r[1])] / r[2] for r in rows if r[2] > 0 and (r[0], r[1]) in S['fe']], .25)
        lj = sum(r[I['lj']] for r in win) / 50
        hs = sum(r[I['housing']] or 0 for r in rows)
        cold = sum(1 for r in win if r[2] > 0 and r[I['fuelCov']] is not None and r[I['fuelCov']] < 1)
        coldS = sum(1 for r in win if r[2] > 0 and (r[I['cold']] or 0) > 0)
        door = sum(1 for r in win if r[2] > 0 and r[I['t1306R']] is not None and r[I['t1306R']] < 1)
        gate = sum(1 for r in win if r[2] > 0 and r[I['gated']])
        empty = sum(1 for r in rows if r[2] == 0)
        ROWS[(k, X)] = dict(pop=pop, b=b, fd=fd, nat=nat, form=dd - fd - nat, em=em, stv=stv, wsd=wsd, lq=lq, lj=lj, hs=hs, eb=hs - pop, cold=cold, coldS=coldS, door=door, gate=gate, empty=empty)
        o = ROWS[(k, X)]
        P(f'| {k} {X} | {pop:,} | {b:,} | {fd} | {nat} | {o["form"]} | {em} | {stv:,} | {wsd:.3g} | {f3(lq)} | {lj:.0f} | {hs:,.0f} | {hs - pop:,.0f} | {cold:,} | {coldS:,} | {door:,} | {gate:,} | {empty} |')
# ── 표 2 ── 나무꾼 고름 길
P('\n## 표 2 — 나무꾼 고름 길(피커가 나무꾼을 돌려준 모든 부름 · 출생 배정 + 전환 · 400날)\n')
P('길: `scaleEnd` = T1545 저울 맨 끝 줄(저울 맨 위가 나무꾼 — 맨 위에서 바로 돌려주는 줄은 식량 일 · 석공만) · `LJ1283a/b` = T1283 나무 모자람 문(나무꾼 0 / 한 사람 몫 ≥ 식량 쪽) · `LJ1148` = T1148 추위 빚 문 · `LJ717` = 기근 문 안 땔감 한 명 · `LJhouse` = 주거 안전망 · `allocEnd` = 끔 판의 실현 배분 맨 끝 · 그 밖 = 표지 없음. 장인 노동목표 줄은 나무꾼을 돌려주지 않는다(코드).\n')
P('땔감 모자람 = 그 마을 그날 땔감 충당 `_fuelCov` < 1(추위와 따로 — 공통_짧은 낱말)(그 부름 때 칸 — 전날 연료 단계 값) · 잠자리 모자람 = 인구 − 집 > 0 · 목표 항 = 나무 v2 목표 `max(생존 몫 0.05 × N × 30, 지난 쓰임(가드면 0), 파생) + 지음` 가운데 가장 큰 항.\n')
for k in R:
    PK = R[k]['pk']
    lj = [x for x in PK if x[2] == 'lumberjack']
    allp = len(PK)
    P(f'\n### {k} — 피커 부름 {allp:,} · 나무꾼 {len(lj):,}({pct(len(lj), allp)}) · 출생 배정 {sum(1 for x in lj if x[16]):,}\n')
    P('| 길 | 고름 | 출생 배정 | 땔감 모자란 날 | 잠자리 모자란 날 | 땔감이나 잠자리 모자란 날 | 둘 다 아님 | `_fuelCov` 가운데 | 인구 − 집 가운데 | 나무 값 ÷ 바탕 가운데 · 90 % | 이긴 항(생존 · 지난 쓰임 · 파생 · 지음) |')
    P('|---|---|---|---|---|---|---|---|---|---|---|')
    g = C.defaultdict(list)
    for x in lj: g[x[11] or '그 밖'].append(x)
    tot = C.Counter()
    for path in sorted(g, key=lambda p: -len(g[p])) + ['합']:
        xs = lj if path == '합' else g[path]
        n = len(xs)
        cold = sum(1 for x in xs if x[13] is not None and x[13] < 1)
        bed = sum(1 for x in xs if x[14] is not None and x[14] > 0)
        either = sum(1 for x in xs if (x[13] is not None and x[13] < 1) or (x[14] is not None and x[14] > 0))
        win = C.Counter()
        prs = []
        for x in xs:
            t = x[17]
            if not isinstance(t, list): win['?'] += 1; continue
            subsT, flowRaw, guard, dT, bT = (t[0] or 0), (t[1] or 0), t[2], (t[3] or 0), (t[4] or 0)
            terms = {'생존': subsT, '지난 쓰임': 0 if guard else flowRaw, '파생': dT, '지음': bT}
            win[max(terms, key=terms.get)] += 1; prs.append(t[7])
        ws = ' · '.join(str(win.get(w, 0)) for w in ('생존', '지난 쓰임', '파생', '지음')) + (f' · ? {win["?"]}' if win.get('?') else '')
        P(f'| {path} | {n:,} | {sum(1 for x in xs if x[16]):,} | {cold:,} | {bed:,} | {either:,} ({pct(either, n)}) | {n - either:,} | {f3(q([x[13] for x in xs], .5))} | {f3(q([x[14] for x in xs], .5))} | {f3(q(prs, .5))} · {f3(q(prs, .9))} | {ws} |')
    # 가드 표지
    gd = C.Counter(x[17][2] for x in lj if isinstance(x[17], list))
    P(f'\n지난 쓰임 가드(`subsGuard(wood, price)`): ' + ' · '.join(f'{"켬(지난 쓰임 0)" if a else "끔"} {b}' for a, b in gd.items()))
    # 50날 줄 나무꾼 고름
    P('\n50날 줄 나무꾼 고름(땔감이나 잠자리 모자란 날 몫): ' + ' · '.join(f'{X}: {sum(1 for x in lj if X - 50 < x[0] <= X):,}({pct(sum(1 for x in lj if X - 50 < x[0] <= X and ((x[13] is not None and x[13] < 1) or (x[14] is not None and x[14] > 0))), sum(1 for x in lj if X - 50 < x[0] <= X))})' for X in range(50, 401, 50)))
    # 전환(실제 옮김) 중 나무꾼으로
    SW = R[k]['swl']
    tolj = [x for x in SW if x[4] == 'lumberjack']; frlj = [x for x in SW if x[3] == 'lumberjack']
    P(f'\n실제 전환: → 나무꾼 {len(tolj):,} · 나무꾼 → {len(frlj):,} · 출생 나무꾼 {sum(r[I["birthsLJ"]] for r in R[k]["wl"]):,}')
# ── 표 3 ── 나무 장부
P('\n## 표 3 — 나무 장부(마을 합 · 통나무 단위)\n')
P('벰 = 그날 생산(`dailyProductionBuf.wood`) · 땔감 = 연료 단계가 곳간에서 꺼낸 통나무 · 집 = 랩 집터 크루가 곳간에서 꺼낸 통나무(`actFromGranary(wood)` — t17 은 `_t400Live` 라 econ 의 `built × HOUSE_WOOD` 차감은 0 · 크루는 그날 econ 틱 뒤라 다음 날 줄에 적힘) · 그 밖 지음 = `_cons(wood)` 합 − 땔감 − 집(노 · 숯가마 · 말뚝 · 집 크루 …) · 생존 몫 당김 = v2 `tickSubsistence` 가 곳간에서 뺀 통나무(효과 0) · 썩음 = v2 `tickDecay` 앞뒤 차 · 보냄 = 떠난 나무 짐 낱개 · 들어옴(남은 셈) = 곳간 변화 − (벰 − 나머지 쓰임).\n')
P('| 팔 · 날 | 벰 | 땔감 | 집 | 그 밖 지음 | 생존 몫 당김 | 썩음 | 보냄 | 들어옴(남은 셈) | 끝 곳간 | 땔감 바람 | 땔감 충당(땔감 ÷ 바람) |')
P('|---|---|---|---|---|---|---|---|---|---|---|---|')
SHIP = {}
for k in R:
    W = R[k]['wl']
    for lo, hi in ((1, 200), (1, 400), (201, 400)):
        xs = [r for r in W if lo <= r[0] <= hi]
        if not xs: continue
        s = {c: sum((r[I[c]] or 0) for r in xs) for c in ('felled', 'fuelWood', 'houseWood', 'consWood', 'subsDraw', 'decay', 'ship', 'fuelNeed', 'crewWood')}
        other = s['consWood'] - s['fuelWood'] - s['houseWood'] - s['crewWood']
        byv = C.defaultdict(list)
        for r in W: byv[r[1]].append(r)
        st0 = 0; st1 = 0
        for vv, rs in byv.items():
            rs.sort(key=lambda r: r[0])
            a = [r for r in rs if r[0] < lo]; b = [r for r in rs if r[0] <= hi]
            st0 += (a[-1][I['stock']] if a else 0); st1 += (b[-1][I['stock']] if b else 0)
        used = s['fuelWood'] + s['houseWood'] + s['crewWood'] + other + s['subsDraw'] + s['decay'] + s['ship']
        resid = (st1 - st0) - (s['felled'] - used)
        SHIP[(k, lo, hi)] = (s['ship'] / s['felled'] if s['felled'] else None, s['fuelWood'] / s['fuelNeed'] if s['fuelNeed'] else None)
        P(f'| {k} {lo} ~ {hi} | {s["felled"]:,.0f} | {s["fuelWood"]:,.0f} | {s["houseWood"] + s["crewWood"]:,.0f} | {other:,.0f} | {s["subsDraw"]:,.0f} | {s["decay"]:,.0f} | {s["ship"]:,.0f} | {resid:,.0f} | {st1:,.0f} | {s["fuelNeed"]:,.0f} | {pct(s["fuelWood"], s["fuelNeed"])} |')
P('\n(시작 곳간 = 첫 줄 전이라 1 ~ 200 의 "들어옴" 에는 첫날 곳간이 섞인다.)')
P('\n### 빈 잠자리 ÷ 인구(마을마다 · 인구 > 0)\n')
P('| 팔 · 날 | 마을 | 가운데 | 90 % | 10 % | 빈 잠자리 < 0(잠자리 모자람) 마을 |')
P('|---|---|---|---|---|---|')
for k in R:
    for X in (200, 300, 400):
        rows = [r for r in R[k]['wl'] if r[0] == X and r[2] > 0]
        if not rows: continue
        e = [((r[I['housing']] or 0) - r[2]) / r[2] for r in rows]
        P(f'| {k} {X} | {len(rows)} | {q(e, .5):.3g} | {q(e, .9):.3g} | {q(e, .1):.3g} | {sum(1 for x in e if x < 0)} |')
open(f'{D}/표.md', 'w').write('\n'.join(out) + '\n')
json.dump({f'{k}|{X}': v for (k, X), v in ROWS.items()}, open(f'{D}/rows.json', 'w'))
print('\n'.join(out))

P('\n## 표 4 — 나무 값 ÷ 바탕 · 이긴 목표 항(마을-날 · 인구 > 0 · 그날 썩음 뒤 값)\n')
P('| 팔 · 날 | 마을-날 | 값 ÷ 바탕 가운데 · 90 % | 이긴 항(생존 · 지난 쓰임 · 파생 · 지음 · 0) | 보냄 ÷ 벰 | 땔감 충당 |')
P('|---|---|---|---|---|---|')
for k in R:
    W = R[k]['wl']
    if not W or len(W[0]) <= I['woodTerms']: P(f'| {k} | 칸 없음(T1720 판) | — | — | — | — |'); continue
    for lo, hi in ((1, 200), (201, 400), (1, 400)):
        xs = [r for r in W if lo <= r[0] <= hi and r[2] > 0 and isinstance(r[I['woodTerms']], list)]
        pr = [r[I['woodTerms']][7] for r in xs]
        win = C.Counter()
        for r in xs:
            t = r[I['woodTerms']]; terms = {'생존': t[0] or 0, '지난 쓰임': 0 if t[2] else (t[1] or 0), '파생': t[3] or 0, '지음': t[4] or 0}
            m = max(terms, key=terms.get); win[m if terms[m] > 0 else '0'] += 1
        sh = SHIP.get((k, lo, hi), (None, None))
        P(f'| {k} {lo} ~ {hi} | {len(xs):,} | {f3(q(pr, .5))} · {f3(q(pr, .9))} | ' + ' · '.join(str(win.get(w, 0)) for w in ('생존', '지난 쓰임', '파생', '지음', '0')) + f' | {"—" if sh[0] is None else f"{sh[0]:.2f}"} | {"—" if sh[1] is None else f"{100*sh[1]:.1f} %"} |')
open(f'{D}/표.md', 'w').write('\n'.join(out) + '\n')

# T1713 표 — /tmp/t1713 팔들(probe.js) → /tmp/t1713/표.md
import json, os, re, statistics as st, collections as C, sys
DD = '/tmp/t1713'
ALL = [('ⓕ', 'f', '값표 끔'), ('ⓘ', 'i', '`T1152_MARKET=1 T1152_ONLY=cal`(① 만 · 곡식 낱낱)'), ('ⓙ', 'j', '`T1152_MARKET=1 T1152_ONLY=cal T1152_POOL=1`(열량 하나)'),
       ('ⓚ', 'k', '`T1152_MARKET=1 T1152_POOL=1`(열량 하나 + 걸음 값)'), ('ⓛ', 'l', 'ⓙ + `T1713_NEED_TARGET=1`'), ('ⓜ', 'm', 'ⓚ + `T1713_NEED_TARGET=1`')]
ARMS = [x for x in ALL if os.path.exists(f'{DD}/{x[1]}_raw.json')]
R = {k: json.load(open(f'{DD}/{n}_raw.json')) for k, n, _ in ARMS}
GRAIN = {'food', 'wheat', 'rice', 'barley', 'millet', 'cooked_food'}
out = []; P = out.append
def med(x): x = [v for v in x if v is not None]; return st.median(x) if x else float('nan')
def lq(x): x = sorted(v for v in x if v is not None); return x[int(0.25 * (len(x) - 1) + 0.5)] if x else float('nan')
def pct(a, b): return f'{100*a/b:.1f} %' if b else '—'
VD = {k: {(r[0], r[1]): r for r in R[k]['vd']} for k in R}
VX = {k: {(r[0], r[1]): r for r in R[k]['vx']} for k in R}
P('# T1713 표 — 시드 1020 × 200날 · 판틀 = T1692(`T1297_BIRTH_FOOD=1 T1306_BIRTH_GRADE=1` · `T1452_SHADOW=1` · `T1545_JOB_SCALE` 안 줌)\n')
for k, n, d in ARMS:
    m = re.search(r'\[T1713 손잡이\][^\n]*', open(f'{DD}/{n}.log').read()); P(f'- {k} {d} — 판 머리 `{m.group(0) if m else "?"}`')
def births(k):
    by = C.defaultdict(list)
    for (d, i), r in VD[k].items(): by[i].append(r)
    b = C.Counter()
    for rs in by.values():
        rs.sort(key=lambda r: r[0])
        for p, x in zip(rs, rs[1:]): b[x[0]] += max(0, x[2] - p[2] + x[5])
    return b
def jumps(k):
    by = C.defaultdict(list)
    for (d, i), r in VD[k].items():
        x = r[18]
        if not x: continue
        v = x[18] / (x[22] or 1)
        if v > 0: by[i].append((d, v))
    j = C.Counter()
    for xs in by.values():
        xs.sort()
        for (d0, a), (d1, b) in zip(xs, xs[1:]):
            if d1 == d0 + 1 and (b / a > 2 or a / b > 2): j[d1] += 1
    return j
P('\n## 표 가 — 날 50 · 100 · 150 · 200(누계는 1날부터)\n')
cols = ['인구', '출생', '굶어 죽음', '굶는 마을-날', '추운 마을-날(`_fuelCov` < 1)', '집 문 막힌 마을-날', '세계 곳간 날치', '마을 곳간 가운데 · 아래 사분위', '짐 몫 곡식 · 나무', '곡식 나감 ÷ 거둠', '굶는 마을로 간 곡식 짐(낱개 · 번)', '뛴 날']
P('| 팔 · 날 | ' + ' | '.join(cols) + ' |'); P('|---|' + '---|' * len(cols))
SUM = {}
for k in R:
    B = births(k); J = jumps(k)
    its = list(zip(R[k]['it'], R[k]['it2'], R[k]['it3']))
    for D in (50, 100, 150, 200):
        rows = [r for (dd, i), r in VD[k].items() if dd == D and r[2] > 0]
        pop = sum(r[2] for r in rows)
        bc = sum(v for dd, v in B.items() if dd <= D)
        fdc = sum(r[4] for (dd, i), r in VD[k].items() if dd <= D)
        stv = sum(1 for (dd, i), r in VD[k].items() if dd <= D and r[2] > 0 and 0 <= r[3] < r[2])
        cold = sum(1 for (dd, i), x in VX[k].items() if dd <= D and len(x) > 7 and x[7] is not None and x[7] < 1)
        gate = sum(1 for (dd, i), x in VX[k].items() if dd <= D and x[5] and x[5][6])
        wsd = sum(r[3] for r in rows) / max(1, pop)
        vs = [r[3] / r[2] for r in rows]
        sh = C.Counter(); n = 0; gout = 0; gst = 0; gstn = 0
        for x, u, y in its:
            if x[0] <= D and x[3]:
                g = '곡식' if x[2] in GRAIN else x[2]; sh[g] += u; n += u
                if x[2] in GRAIN:
                    gout += u * (y[6] or 1)
                    b = VD[k].get((x[0], x[4]))
                    if b and b[2] > 0 and b[3] < b[2]: gst += u; gstn += 1
        harv = sum(r[14] for (dd, i), r in VD[k].items() if dd <= D)
        jj = sum(v for dd, v in J.items() if dd <= D)
        P(f'| {k} · {D} | {pop:,} | {bc:,} | {fdc:,} | {stv:,} | {cold:,} | {gate:,} | {wsd:.3g} | {med(vs):.3g} · {lq(vs):.3g} | {pct(sh["곡식"], n)} · {pct(sh["wood"], n)} | {gout/max(1e-9, harv):.3f} | {gst:,.0f} · {gstn} | {jj:,} |')
        if D == 200: SUM[k] = dict(pop=pop, b=bc, fd=fdc, stv=stv, cold=cold, gate=gate, wsd=wsd, lq=lq(vs), g=pct(sh['곡식'], n), w=pct(sh['wood'], n), j=jj, gst=gst)
P('\n첫 줄용(날 200): ' + ' / '.join(f'{k} 인구 {s["pop"]:,} · 굶어 죽음 {s["fd"]} · 굶는 마을-날 {s["stv"]:,} · 추운 {s["cold"]:,} · 곳간 {s["wsd"]:.3g} · 곡식 {s["g"]} · 나무 {s["w"]} · 집 문 {s["gate"]:,} · 뛴 날 {s["j"]}' for k, s in SUM.items()))
# ── 표 2 — 바란 양(먹지 않는 생존 몫 품목) ──
SUBS = {'wood': 0.05, 'stone': 0.04, 'tool': 0.005, 'salt': 0.015, 'hide': 0.012, 'leather': 0.008, 'fur': 0.005, 'cotton': 0.006, 'flax': 0.005, 'hemp': 0.004}
for k in [x for x in ('ⓕ', 'ⓙ', 'ⓘ') if x in R and R[x].get('nd')]:
    nd = R[k]['nd']; NI = R[k]['NEEDI']
    P(f'\n## 표 2 — 생존 몫 × 30 ÷ (그날 바란 양 × 30) = 생존 몫 × N ÷ 그날 바란 양 · {k} 마을-날 {len(nd):,}(추운 = `_coldStress` > 0)\n')
    P('| 품목 | 생존 몫/인/날 | 그날 바란 양(쓰임 자리) | 추운 마을-날: 비 가운데 (사분위) · 바란 양 0 인 몫 | 따뜻한 마을-날: 비 가운데 (사분위) · 바란 양 0 인 몫 | 지난 30날 쓴 양(`_consEMA`) 0 인 몫 |')
    P('|---|---|---|---|---|---|')
    def want(r, x):
        N = x[2]; fu, hb, tw, cw, sm = x[5], x[6], x[7], x[8], x[9]
        if r == 'wood':
            w = 0
            if fu: w += max(0, fu[0] - fu[1] - fu[2])
            if hb and not hb[3]: w += hb[0] * hb[1]
            return w
        if r == 'stone':
            w = sm[0] if sm else 0
            if hb: w += hb[0] * hb[2]
            return w
        if r == 'tool': return tw or 0
        if r == 'salt': return sm[1] if sm else 0
        if r in ('hide', 'leather', 'fur', 'hemp'):   # 옷감 보온 합(갈래 없이) — 품목마다는 안 선다
            return (cw[0] * cw[1]) if cw else 0
        return None
    site = {'wood': '땔감 `fuelNeed` − 짚 − 잔가지(6951) + 집 `houseDayBuild` × 목재 단가(6979)', 'stone': '부대 시설 `N × STONE_MAINT_PC`(6925) + 집 석재 `houseDayBuild` × 석재 단가(6986)', 'tool': '도구 마모 `toolWear`(6672 · 도구 쓰는 일꾼 수)', 'salt': '`N × SALT_DAILY_PC`(6705 · `T17_SALT`)',
            'hide': '옷 마모 `_wear` × 보온 3(6917 · 옷감 넷의 보온 합 — 품목 몫 없음)', 'leather': '〃(보온 합)', 'fur': '〃(보온 합)', 'hemp': '〃(보온 합)', 'cotton': '없음(`tickSubsistence` 빼기뿐)', 'flax': '없음(`tickSubsistence` 빼기뿐)'}
    for r in NI:
        j = NI.index(r); cs, ws = [], []; c0 = w0 = cn = wn = 0; e0 = 0
        for x in nd:
            N = x[2]
            if not N: continue
            if x[10][j] == 0: e0 += 1
            w = want(r, x)
            if w is None: continue
            cold = (x[3] or 0) > 0
            if cold: cn += 1
            else: wn += 1
            if w <= 0:
                if cold: c0 += 1
                else: w0 += 1
                continue
            (cs if cold else ws).append(SUBS[r] * N / w)
        def qq(a):
            a = sorted(a); n = len(a)
            return f'{a[n//2]:.3g} ({a[n//4]:.3g} ~ {a[(3*n)//4]:.3g})' if n else '—'
        P(f'| {r} | {SUBS[r]} | {site[r]} | {qq(cs)} · {pct(c0, cn)} | {qq(ws)} · {pct(w0, wn)} | {pct(e0, len(nd))} |')
open(f'{DD}/표.md', 'w').write('\n'.join(out) + '\n'); print('\n'.join(out))

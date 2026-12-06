# T1692 표 — /tmp/t1692 f · g · h · i (probe.js) → 표.md
import json, os, re, statistics as st, collections as C
DD = '/tmp/t1692'
ARMS = [('ⓕ', 'f', False), ('ⓖ', 'g', True), ('ⓗ', 'h', False), ('ⓘ', 'i', False)]
ARMS = [x for x in ARMS if os.path.exists(f'{DD}/{x[1]}_raw.json')]
R = {k: json.load(open(f'{DD}/{n}_raw.json')) for k, n, _ in ARMS}
M = {k: json.load(open(f'{DD}/{n}.json')) for k, n, _ in ARMS}
FLOW = {k: f for k, _, f in ARMS}
GRAIN = {'food', 'wheat', 'rice', 'barley', 'millet', 'cooked_food'}
out = []; P = out.append
def q(x):
    x = sorted(v for v in x if v is not None); n = len(x)
    if not n: return '—'
    f = lambda p: x[min(n - 1, int(p * (n - 1) + 0.5))]
    return f'{f(.5):.3g} ({f(.25):.3g} ~ {f(.75):.3g})'
def med(x): x = [v for v in x if v is not None]; return st.median(x) if x else float('nan')
def lq(x): x = sorted(v for v in x if v is not None); return x[int(0.25 * (len(x) - 1) + 0.5)] if x else float('nan')
def pct(a, b): return f'{100*a/b:.1f} %' if b else '—'
VD = {k: {(r[0], r[1]): r for r in R[k]['vd']} for k in R}
VX = {k: {(r[0], r[1]): r for r in R[k]['vx']} for k in R}
P('# T1692 표 — 시드 1020 × 200날 · 판틀 = T1689 ⓕ(`T1545_JOB_SCALE` 안 줌 · `T1297_BIRTH_FOOD=1 T1306_BIRTH_GRADE=1`) · `T1452_SHADOW=1`\n')
P('팔: ⓕ 값표 끔 · ⓖ `T1649_PRICE_FLOW=1 T1152_MARKET=1 T1152_ONLY=tc` · ⓗ `T1152_MARKET=1`(① + ②) · ⓘ `T1152_MARKET=1 T1152_ONLY=cal`(① 만)\n')
for k, n, _ in ARMS:
    m = re.search(r'\[T1692 손잡이\][^\n]*', open(f'{DD}/{n}.log').read()); P(f'- {k} 판 머리: `{m.group(0) if m else "?"}`')
    hc = [x[6] for x in R[k]['vx'] if len(x) > 6 and x[6]]
    if hc:
        byd = {}
        for x in R[k]['vx']:
            if len(x) > 6 and x[6] and x[0] not in byd: byd[x[0]] = x[6]
        P(f'  - 달력 곡선 H · 탄력(날 1 · 50 · 100 · 150 · 200): ' + ' · '.join(f'{d}: {byd[d][0]:.4g} · {byd[d][1]:.4g}' for d in (1, 50, 100, 150, 200) if d in byd))
def price(k, x):
    if FLOW[k]: return x[7], x[6]
    return x[18] / (x[22] or 1), x[19]
def births_by_day(k):
    by = C.defaultdict(list)
    for (d, i), r in VD[k].items(): by[i].append(r)
    b = C.Counter()
    for rs in by.values():
        rs.sort(key=lambda r: r[0])
        for p, x in zip(rs, rs[1:]): b[x[0]] += max(0, x[2] - p[2] + x[5])
    return b
def jumps_by_day(k):
    by = C.defaultdict(list); cap = C.Counter()
    for (d, i), r in VD[k].items():
        x = r[18]
        if not x: continue
        v, cl = price(k, x)
        if cl == 1: cap[d] += 1
        if v > 0: by[i].append((d, v))
    j = C.Counter()
    for xs in by.values():
        xs.sort()
        for (d0, a), (d1, b) in zip(xs, xs[1:]):
            if d1 == d0 + 1 and (b / a > 2 or a / b > 2): j[d1] += 1
    return j, cap
P('\n## 표 가 — 날 50 · 100 · 150 · 200(누계는 1날부터)\n')
cols = ['인구', '출생 누계', '굶어 죽음 누계', '굶는 마을-날 누계', '세계 곳간 날치(Σ식량 ÷ Σ사람)', '마을 곳간 날치 가운데 · 아래 사분위', '떠난 짐 몫 곡식 · 나무(누계)', '실려 나간 곡식 ÷ 거둔 곡식(누계 · 식량 환산)', '뛴 날 누계', '상한 닿은 마을-날 누계']
P('| 팔 · 날 | ' + ' | '.join(cols) + ' |'); P('|---|' + '---|' * len(cols))
SUM = {}
for k in R:
    B = births_by_day(k); J, CAP = jumps_by_day(k)
    its = list(zip(R[k]['it'], R[k]['it2'], R[k]['it3']))
    for D in (50, 100, 150, 200):
        rows = [r for (d, i), r in VD[k].items() if d == D and r[2] > 0]
        pop = sum(r[2] for r in rows)
        bc = sum(v for d, v in B.items() if d <= D)
        fdc = sum(r[4] for (d, i), r in VD[k].items() if d <= D)
        stv = sum(1 for (d, i), r in VD[k].items() if d <= D and r[2] > 0 and 0 <= r[3] < r[2])
        wsd = sum(r[3] for r in rows) / max(1, pop)
        vs = [r[3] / r[2] for r in rows]
        sh = C.Counter(); n = 0; gout = 0
        for x, u, y in its:
            if x[0] <= D and x[3]:
                g = '곡식' if x[2] in GRAIN else x[2]; sh[g] += u; n += u
                if x[2] in GRAIN: gout += u * (y[6] or 1)
        harv = sum(r[14] for (d, i), r in VD[k].items() if d <= D)
        jj = sum(v for d, v in J.items() if d <= D); cc = sum(v for d, v in CAP.items() if d <= D)
        P(f'| {k} · {D} | {pop:,} | {bc:,} | {fdc:,} | {stv:,} | {wsd:.3g} | {med(vs):.3g} · {lq(vs):.3g} | {pct(sh["곡식"], n)} · {pct(sh["wood"], n)} | {gout/max(1e-9, harv):.3f} | {jj:,} | {cc:,} |')
        if D == 200: SUM[k] = dict(pop=pop, b=bc, fd=fdc, stv=stv, wsd=wsd, lq=lq(vs), g=100 * sh['곡식'] / max(1, n), j=jj)
# 표 나 — 출생 항
def terms(k, lo, hi):
    t = C.defaultdict(float); m = C.defaultdict(list); n = 0
    for (d, i), x in VX[k].items():
        if not (lo < d <= hi) or len(x) < 6 or not x[5]: continue
        z = x[5]; n += 1
        K, logi, hun, hea, hap, pre, gated, dP, nat, r1306, gate, slot, prod, fuel, hous = z
        for nm, v in (('logi', logi), ('nat', nat), ('hun', hun), ('hea', hea), ('hap', hap), ('pre', pre), ('dP', dP)):
            if v is not None: t[nm] += v
        pre_d = sum(v for v in (logi, nat, hun, hea, hap, pre) if v is not None)
        t['pre'] = t['pre']  # 위신 합은 위 줄
        t['predoor'] += pre_d
        if gated: t['gated'] += 1
        if gate: t['gate'] += 1
        m['r1306'].append(r1306); m['K'].append(K); m['slot'].append(slot); m['prod'].append(prod); m['fuel'].append(fuel)
        N = VD[k].get((d, i)); 
        if N and K: m['NK'].append(N[2] / K)
    return t, m, n
if 'ⓕ' in R and 'ⓖ' in R:
    P('\n## 표 나 — 출생이 서는 줄(ⓕ ↔ ⓖ · 마을-날 합 · 50날 묶음)\n')
    P('코드(`sim/economy-sim.js` `tickVillage` 5) · 순서대로):')
    P('- `_logiTerm = POP_GROWTH_RATE × N × (1 − (N ÷ K)^θ)` · K = min(자리 slotK · 식량 흐름 prodK · 땔감 fuelK)(`T1373_HOME_CAP` 켬이면 min(prodK, fuelK))')
    P('- `dP += t1206Expected(v)`(그날 기대 자연사 · T1206)')
    P('- `_hungerTerm`(T1074 끔일 때만 — 흐름 음수 · 못 먹은 몫) · `_happyTerm = (h − 0.5) × 0.6 × N × r` · `_healthTerm` · `_prestigeTerm`')
    P('- 집 문 `_gated`(N ≥ 집 상한이면 dP = 0) → (T1555 끔) → **출생 먹을 것 문** `T1297` · `T1306` 단계 몫 `t1306GradeDP`(곳간 < (N + 1) × 하루치 × 필요 날이면 dP × 비율)\n')
    P('| 날 | 로지스틱 합 ⓕ → ⓖ | 기대 자연사 합 | 굶주림 | 행복 | 건강 | 위신 | 문 앞 dP 합 | 문 뒤 dP 합 | 문이 닫은(몫 < 1) 마을-날 | 집 문 막힘 | N ÷ K 가운데 | K 가운데 · slot · prod · fuel |'); P('|---|---|---|---|---|---|---|---|---|---|---|---|---|')
    for lo in range(0, 200, 50):
        a, ma, na = terms('ⓕ', lo, lo + 50); b, mb, nb = terms('ⓖ', lo, lo + 50)
        f = lambda key: f'{a[key]:.1f} → {b[key]:.1f}'
        P(f'| {lo+1} – {lo+50} | {f("logi")} | {f("nat")} | {f("hun")} | {f("hap")} | {f("hea")} | {f("pre")} | {f("predoor")} | {f("dP")} | {int(a["gate"]):,} → {int(b["gate"]):,} | {int(a["gated"]):,} → {int(b["gated"]):,} | {med(ma["NK"]):.3g} → {med(mb["NK"]):.3g} | {med(ma["K"]):.3g} · {med(ma["slot"]):.3g} · {med(ma["prod"]):.3g} · {med(ma["fuel"]):.3g} → {med(mb["K"]):.3g} · {med(mb["slot"]):.3g} · {med(mb["prod"]):.3g} · {med(mb["fuel"]):.3g} |')
if 'ⓕ' in R and 'ⓖ' in R:
    P('\n집(`v.housing` 합 · 날 끝) ↔ 인구:')
    for D in (50, 100, 150, 200):
        hh = {k: sum((x[5][14] or 0) for x in R[k]['vx'] if x[0] == D and x[5]) for k in ('ⓕ', 'ⓖ')}
        pp = {k: sum(r[2] for (d, i), r in VD[k].items() if d == D) for k in ('ⓕ', 'ⓖ')}
        P(f'- 날 {D}: 집 ⓕ {hh["ⓕ"]:,.0f} (인구 {pp["ⓕ"]:,}) ↔ ⓖ {hh["ⓖ"]:,.0f} (인구 {pp["ⓖ"]:,})')
# 표 다 — 곡식 내보낸 마을-날
for k in [x for x in ('ⓖ', 'ⓕ') if x in R]:
    rows = []
    seen = set()
    for x in R[k]['it']:
        if x[3] and x[2] in GRAIN and (x[0], x[1]) not in seen:
            seen.add((x[0], x[1])); d, a = x[0], x[1]
            r = VD[k].get((d, a))
            if not r or r[2] <= 0: continue
            sd = r[3] / r[2]
            fut = [VD[k].get((d + t, a)) for t in range(1, 61)]
            fut = [f for f in fut if f and f[2] > 0]
            if not fut: continue
            mn = min(f[3] / f[2] for f in fut); stv = any(0 <= f[3] < f[2] for f in fut)
            rows.append((d, a, sd, mn, stv, d + 60 <= 200))
    full = [r for r in rows if r[5]]
    P(f'\n## 표 다 — {k} 곡식을 내보낸 마을-날 {len(rows):,}(그 가운데 뒤 60날이 판 안 {len(full):,})\n')
    P(f'- 그날 곳간 날치 {q([r[2] for r in rows])} · 그 뒤 60날 가장 낮은 곳간 날치 {q([r[3] for r in rows])} · **그 뒤 60날 안에 굶은(곳간 < 하루치) 몫 {pct(sum(1 for r in rows if r[4]), len(rows))}**(뒤 60날이 판 안인 것만 {pct(sum(1 for r in full if r[4]), len(full))})')
    for lo in range(0, 200, 50):
        rr = [r for r in rows if lo < r[0] <= lo + 50]
        P(f'  - {lo+1} – {lo+50}날에 내보냄 {len(rr):,} · 그날 곳간 {med([r[2] for r in rr]):.3g} 날치 · 뒤 60날 가장 낮음 {med([r[3] for r in rr]):.3g} · 굶은 몫 {pct(sum(1 for r in rr if r[4]), len(rr))}')
open(f'{DD}/표.md', 'w').write('\n'.join(out) + '\n'); print('\n'.join(out))

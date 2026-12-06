# T1689 표 — /tmp/t1689 a · c · f · g (probe.js) → 표.md
import json, sys, os, re, statistics as st, collections as C
DD = '/tmp/t1689'
ARMS = [('ⓐ', 'a', False), ('ⓒ', 'c', True), ('ⓕ', 'f', False), ('ⓖ', 'g', True)]
ARMS = [x for x in ARMS if os.path.exists(f'{DD}/{x[1]}_raw.json')]
R = {k: json.load(open(f'{DD}/{n}_raw.json')) for k, n, _ in ARMS}
M = {k: json.load(open(f'{DD}/{n}.json')) for k, n, _ in ARMS}
FLOW = {k: f for k, _, f in ARMS}
GRAIN = {'food', 'wheat', 'rice', 'barley', 'millet', 'cooked_food'}
TAU = 0.03; c1, c2 = 1932, 3180
out = []; P = out.append
def q(x):
    x = sorted(v for v in x if v is not None); n = len(x)
    if not n: return '—'
    f = lambda p: x[min(n - 1, int(p * (n - 1) + 0.5))]
    return f'{f(.5):.3g} ({f(.25):.3g} ~ {f(.75):.3g})'
def med(x): x = [v for v in x if v is not None]; return st.median(x) if x else float('nan')
def pct(a, b): return f'{100*a/b:.1f} %' if b else '—'
VD = {k: {(r[0], r[1]): r for r in R[k]['vd']} for k in R}
VX = {k: {(r[0], r[1]): r for r in R[k]['vx']} for k in R}
def starving(k): return {(d, i) for (d, i), r in VD[k].items() if r[2] > 0 and 0 <= r[3] < r[2]}
def grain_got(k): return {(x[0], x[4]) for x in R[k]['it'] if x[2] in GRAIN and x[3]}
P('# T1689 표 — 시드 1020 × 200날 · `T1452_SHADOW=1` · ⓐ `T1545_JOB_SCALE=2` · ⓒ ⓐ + `T1649_PRICE_FLOW=1 T1152_MARKET=1 T1152_ONLY=tc` · ⓕ `T1297_BIRTH_FOOD=1 T1306_BIRTH_GRADE=1`(T1545 안 줌) · ⓖ ⓕ + `T1649_PRICE_FLOW=1 T1152_MARKET=1 T1152_ONLY=tc`\n')
for k, n, _ in ARMS:
    m = re.search(r'\[T1689 손잡이\][^\n]*', open(f'{DD}/{n}.log').read()); P(f'- {k} 판 머리: `{m.group(0) if m else "?"}`')
# ── 1 ──
if 'ⓒ' in R:
    k = 'ⓒ'; S = starving(k); got = grain_got(k)
    IT = R[k]['it']; I3 = R[k]['it3']
    idx = {(x[0], x[1], y[0]): (x, y) for x, y in zip(IT, I3)}
    pos = C.defaultdict(lambda: C.defaultdict(float))   # (d,b) → a → 가장 큰 곡식 다리 남는 값(그 차례)
    leg_k = {}
    for l in R[k]['legs']:
        if l[12] > 0 and (l[0], l[2]) in S:
            if l[12] > pos[(l[0], l[2])][l[1]]: pos[(l[0], l[2])][l[1]] = l[12]; leg_k[(l[0], l[2], l[1])] = l[16]
    miss = [x for x in S - got if x in pos]
    P(f'\n## 1. 이긴 다리 ↔ 진 곡식 다리(ⓒ · 굶는 마을-날 {len(S):,} · 곡식이 안 간 날 가운데 남는 값 > 0 곡식 다리가 있던 날 {len(miss):,})\n')
    ratio = []; cat = C.defaultdict(list); gwin = []
    for d, b in miss:
        for a, gp in pos[(d, b)].items():
            kk = leg_k[(d, b, a)]; xy = idx.get((d, a, kk))
            if not xy: continue
            x, y = xy; wp = y[1]
            if wp <= 0 or gp <= 0: continue
            ratio.append(wp / gp)
            g = '곡식(다른 마을로)' if x[2] in GRAIN else x[2]
            cat[g].append((x, y, gp))
            if x[2] in GRAIN: gwin.append((d, b, x[4], x, y, gp))
    P(f'- 파는 마을-차례 {len(ratio):,} · **이긴 다리 남는 값 ÷ 굶는 마을로 가는 곡식 다리 남는 값(둘 다 짐 수 곱한 것) = 가운데 {med(ratio):.3g} 배** (사분위 {q(ratio)})\n')
    P('| 이긴 품목 | 차례 | 이긴 남는 값 ÷ 곡식 다리 | 받는 값 ÷ 파는 값 | 받는 곳 재고 바닥 0.1 | 받는 곳 값 상한 | 파는 곳 재고 바닥 0.1 |'); P('|---|---|---|---|---|---|---|')
    for g, xs in sorted(cat.items(), key=lambda kv: -len(kv[1]))[:9]:
        rr = [y[1] / gp for x, y, gp in xs]; pr = [y[4] / y[3] for x, y, gp in xs if y[3] > 0]
        fl = [y[5] for x, y, gp in xs if y[5]]
        P(f'| {g} | {len(xs):,} | {med(rr):.3g} | {med(pr):.3g} | {pct(sum(1 for f in fl if f[0][0]), len(fl))} | {pct(sum(1 for f in fl if f[0][1] == 1), len(fl))} | {pct(sum(1 for f in fl if f[1][0]), len(fl))} |')
    # 다른 마을로 간 곡식 — 받는 곳 칸 비교
    rows_o = [VD[k].get((d, bb)) for d, b, bb, x, y, gp in gwin]; rows_s = [VD[k].get((d, b)) for d, b, bb, x, y, gp in gwin]
    def cells(rs):
        rs = [r[18] for r in rs if r and r[18]]
        return f'인구 {q([r[0]/30 for r in rs])} · 곳간 {q([r[1] for r in rs])} · 듦(어제 산출 × 30) {q([r[2] for r in rs])} · 비 {q([r[0]/max(1e-9, r[1]+r[2]) for r in rs])} · 곡식 값 ÷ 기준 {q([r[7] for r in rs])}'
    P(f'\n"다른 마을로 간 곡식"이 이긴 차례 {len(gwin):,}:')
    P(f'- 그 받는 곳: {cells(rows_o)} · 굶는 곳인 몫 {pct(sum(1 for d, b, bb, *_ in gwin if (d, bb) in S), len(gwin))}')
    P(f'- 진 굶는 마을: {cells(rows_s)}')
    P(f'- 그 두 다리의 거리 · 받는 값(앞날 · 신선도 뒤) — 이긴 곳 받는 값 ÷ 파는 값 {q([y[4]/y[3] for *_, x, y, gp in gwin if y[3] > 0])} · 이긴 짐 수 {q([y[2] for *_, x, y, gp in gwin])}')
# ── 2 ──
P('\n## 2. 사람이 는 까닭 — ⓐ ↔ ⓒ(50날 묶음 · 마을 합 · 출생 = 인구 차 + 죽음 · 떠남/옴은 안 가름)\n')
def bstats(k, lo, hi):
    by = C.defaultdict(list)
    for (d, i), r in VD[k].items(): by[i].append(r)
    b = de = fd = 0
    for rs in by.values():
        rs.sort(key=lambda r: r[0])
        for p, x in zip(rs, rs[1:]):
            if lo < x[0] <= hi: b += max(0, x[2] - p[2] + x[5]); de += x[5]; fd += x[4]
    end = sum(r[2] for (d, i), r in VD[k].items() if d == hi)
    hs = [VX[k][(d, i)][2] for (d, i) in VX[k] if lo < d <= hi]
    fdays = [r[3] / r[2] for (d, i), r in VD[k].items() if lo < d <= hi and r[2] > 0]
    return b, de, fd, end, med(hs), med(fdays)
P('| 날 | 출생 ⓐ → ⓒ | 죽음(모두) ⓐ → ⓒ | 굶어 죽음 ⓐ → ⓒ | 끝 인구 ⓐ → ⓒ | T1555 가 읽는 h 가운데 ⓐ → ⓒ | 곳간 식량 ÷ 사람(날치) 가운데 ⓐ → ⓒ |'); P('|---|---|---|---|---|---|---|')
for lo in range(0, 200, 50):
    a = bstats('ⓐ', lo, lo + 50); c = bstats('ⓒ', lo, lo + 50)
    P(f'| {lo+1} – {lo+50} | {a[0]:,} → {c[0]:,} | {a[1]:,} → {c[1]:,} | {a[2]:,} → {c[2]:,} | {a[3]:,} → {c[3]:,} | {a[4]:.3g} → {c[4]:.3g} | {a[5]:.3g} → {c[5]:.3g} |')
ta = sum(bstats('ⓐ', lo, lo + 50)[0] for lo in range(0, 200, 50)); tc = sum(bstats('ⓒ', lo, lo + 50)[0] for lo in range(0, 200, 50))
P(f'\n출생 200날 합 ⓐ {ta:,} → ⓒ {tc:,}')
# ── 3 ──
if 'ⓒ' in R:
    k = 'ⓒ'; S = starving(k)
    rows = []
    for (d, i) in S:
        r = VD[k][(d, i)]; gap = r[7]
        if not (gap > 0): continue
        dead7 = sum(VD[k].get((d + t, i), [0] * 5)[4] for t in range(1, 8))
        x = VX[k].get((d, i)); jv = x[3] if x else None; er = x[4] if x else None
        pv = jv * er if jv is not None and er is not None else None
        rows.append((d, i, gap, dead7, dead7 / gap, pv, (dead7 / gap) * pv if pv is not None else None))
    P(f'\n## 3. 죽음으로 읽은 곡식 값(대 보는 줄 · ⓒ · 굶는 마을-날 {len(S):,} 가운데 그날 못 먹은 몫 > 0 인 날 {len(rows):,})\n')
    P('- **사람 한 명의 값: 코드에 자리 없음**(econ · server 에 사람 값 함수 없음 · T1530 은 쉼의 값 줄기). 대신 = 직업 저울(실현 배분 `allocRealCandidates`)의 1등 값 ÷ 기간(하루 몫) × 남은 삶 날(T1206 생명표 `t1206DayP` 로 센 나이별 기대 남은 날 · 마을 사람 가운데).')
    P(f'- 그날 못 먹은 몫(식량 환산) {q([r[2] for r in rows])} · 그 뒤 이레 굶어 죽음 {q([r[3] for r in rows])} · 식량 한 단위가 막는 죽음 {q([r[4] for r in rows])} · 하루 몫 {q([VX[k][(r[0], r[1])][3] for r in rows])} · 남은 삶 날 {q([VX[k][(r[0], r[1])][4] for r in rows])} · 사람 한 명 값 {q([r[5] for r in rows])}')
    V = {(r[0], r[1]): r[6] for r in rows if r[6] is not None}
    P(f'- **죽음으로 읽은 곡식 값 ÷ 기준 가운데 {med(list(V.values())):.3g}**(사분위 {q(list(V.values()))}) · 0 인 날(이레 안 죽음 0) {pct(sum(1 for v in V.values() if v == 0), len(V))} · 그날 새 꼴 값 ÷ 기준 {q([VD[k][x][18][7] for x in V])}')
    # 다시 고르기(사후 · 차례마다)
    IT = R[k]['it']; I3 = R[k]['it3']
    win = {(x[0], x[1], y[0]): (y[1], x[5]) for x, y in zip(IT, I3)}
    best = {}
    for l in R[k]['legs']:
        key = (l[0], l[2])
        if key not in V or l[5] <= 0 or l[7] <= 0: continue
        pte2 = V[key] * l[5] * (l[8] / l[7])
        p2 = (pte2 * (1 - TAU) * (1 - l[10]) - l[6] * (1 + TAU) - l[9]) * l[11]
        kk = (l[0], l[1], l[16])
        if kk not in best or p2 > best[kk][0]: best[kk] = (p2, l[2])
    hit = set()
    for kk, (p2, b) in best.items():
        w = win.get(kk)
        if w is None: continue
        wp, thr = w
        if p2 > wp and p2 > thr: hit.add((kk[0], b))
    # 뛴 날 — 굶는 날을 죽음 값으로 바꾼 곡식 값 줄
    def jumps(sub):
        by = C.defaultdict(list)
        for (d, i), r in VD[k].items():
            if not r[18]: continue
            v = V.get((d, i), r[18][7]) if sub else r[18][7]
            if v and v > 0: by[i].append((d, v))
        j = 0
        for xs in by.values():
            xs.sort()
            for (d0, a), (d1, b) in zip(xs, xs[1:]):
                if d1 == d0 + 1 and (b / a > 2 or a / b > 2): j += 1
        return j
    P(f'- 그 값을 굶는 받는 곳의 곡식 받는 값으로 놓고 같은 차례에서 다시 고르면(이긴 다리 남는 값 · 기회비용 문과 견줌): **곡식이 가는 굶는 마을-날 {len(hit & S):,} / {len(S):,}**(지금 {len(S & grain_got(k)):,}) · 곡식 값 하루 두 배 넘게 뛴 마을-날 {jumps(False):,} → {jumps(True):,}')
# ── 4 ──
P('\n## 4. 팔마다(T1688 표 1 칸 + 출생)\n')
hdr = ['곡식 다리 걸음 값 ÷ 기준 가까움 · 가운데 · 멂', '곡식 다리 남는 값 > 0', '굶는 마을-날', '그 가운데 곡식 짐이 그 마을로 떠난 날', '굶어 죽음', '출생(200날 합)', '끝 인구', '교역 수', '떠난 짐 몫 곡식 · 나무 · 돌', '곡식 값 하루 두 배 넘게 뛴 마을-날', '곡식 값 상한 닿은 마을-날']
rowsT = {h: {} for h in hdr}
for k in R:
    L = [l for l in R[k]['legs'] if l[5] > 0]
    bands = [[l[9] / l[5] for l in L if lo < l[4] <= hi] for lo, hi in [(-1, c1), (c1, c2), (c2, 1e18)]]
    rowsT[hdr[0]][k] = ' · '.join(f'{med(b):.3g}' for b in bands)
    rowsT[hdr[1]][k] = pct(sum(1 for l in L if l[12] > 0), len(L))
    S = starving(k); rowsT[hdr[2]][k] = f'{len(S):,}'; rowsT[hdr[3]][k] = f'{len(S & grain_got(k)):,}'
    rowsT[hdr[4]][k] = f'{M[k]["fdDeadTot"]}'; rowsT[hdr[5]][k] = f'{sum(bstats(k, lo, lo + 50)[0] for lo in range(0, 200, 50)):,}'
    rowsT[hdr[6]][k] = f'{M[k]["base"]["pop"]:,}'; rowsT[hdr[7]][k] = f'{M[k]["base"]["trades"]:,}'
    sh = C.Counter(); n = 0
    for x, u in zip(R[k]['it'], R[k]['it2']):
        if x[3]: sh['곡식' if x[2] in GRAIN else x[2]] += u; n += u
    rowsT[hdr[8]][k] = ' · '.join(pct(sh[g], n) for g in ('곡식', 'wood', 'stone'))
    by = C.defaultdict(list); cap = 0
    for (d, i), r in VD[k].items():
        x = r[18]
        if not x: continue
        v = x[7] if FLOW[k] else x[18] / (x[22] or 1)
        if (x[6] if FLOW[k] else x[19]) == 1: cap += 1
        if v > 0: by[i].append((d, v))
    j = 0
    for xs in by.values():
        xs.sort()
        for (d0, a), (d1, b) in zip(xs, xs[1:]):
            if d1 == d0 + 1 and (b / a > 2 or a / b > 2): j += 1
    rowsT[hdr[9]][k] = f'{j:,}'; rowsT[hdr[10]][k] = f'{cap:,}'
P('| 칸 | ' + ' | '.join(R) + ' |'); P('|---|' + '---|' * len(R))
for h in hdr: P(f'| {h} | ' + ' | '.join(rowsT[h].get(k, '—') for k in R) + ' |')
# 상인 하루 몫
for k in R:
    L = [l for l in R[k]['legs'] if l[5] > 0]
    P(f'- {k} 곡식 다리 상인 하루 몫 ÷ 기준 {q([l[13]/l[5] for l in L])} · 하루 먹는 양 1(식량 환산) 견줌')
open(f'{DD}/표.md', 'w').write('\n'.join(out) + '\n'); print('\n'.join(out))

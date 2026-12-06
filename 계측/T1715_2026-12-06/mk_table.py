# T1715 표 — /tmp/t1715 f · i · j (probe.js) → /tmp/t1715/표.md
import json, os, statistics as st, collections as C
DD = '/tmp/t1715'
ARMS = [(k, n) for k, n in (('ⓕ', 'f'), ('ⓘ', 'i'), ('ⓙ', 'j')) if os.path.exists(f'{DD}/{n}_raw.json')]
R = {k: json.load(open(f'{DD}/{n}_raw.json')) for k, n in ARMS}
GRAIN = {'food', 'wheat', 'rice', 'barley', 'millet', 'cooked_food'}
out = []; P = out.append
def q(a):
    a = sorted(x for x in a if x is not None); n = len(a)
    return f'{a[n//2]:.3g} ({a[n//4]:.3g} ~ {a[(3*n)//4]:.3g})' if n else '—'
def pct(a, b): return f'{100*a/b:.1f} %' if b else '—'
names = R[ARMS[0][0]]['vName']
for k in R: assert R[k]['vName'][:len(names)] == names[:len(R[k]['vName'])] or True
FISHV = {k: {i for i, nm in enumerate(R[k]['vName']) if nm.startswith('어촌')} for k in R}
P('# T1715 표 — 시드 1020 × 200날 · 판틀 T1713(`T1297_BIRTH_FOOD=1 T1306_BIRTH_GRADE=1` · `T1452_SHADOW=1`) · ⓕ 끔 · ⓘ `T1152_MARKET=1 T1152_ONLY=cal` · ⓙ + `T1152_POOL=1`\n')
# ── 표 1 ──
P('## 표 1 — 어촌 16곳 · 피커가 값을 매긴 마을-날(`allocRealCandidates` · 접는 부름)\n')
P('실제 한 명 더의 산출: 어부 = min(S, raw + raw/n) − min(S, raw)(S = `land.fishSustain` · raw = `_fishRawLast` · 5933 · 5947) · 농부 = 1인 산출(`farmFlowPerDay` 꼴 — 밭 넓이 상한 없음 · 늘 선형) ⇒ 한계 = 평균.')
P('저울 값 = 접은 실현 1인 산출(`_allocEma` ÷ n) × 값(`ctx.w`) × 100(`allocRealCandidates` 2판). 어부의 접은 실현은 상한을 탄 **평균**(S ÷ n)이라 상한이 물면 한계 0 이어도 S ÷ n 으로 남는다.\n')
P('| 팔 | 값 매긴 마을-날 | 어부 칸이 실현 갈래(e.fish > 0) | 상한이 무는(raw ≥ S) 몫 | 어부 저울 ÷ 실제 한계(상한 안 무는 날 · 가운데) | 상한 무는 날 어부 저울 값(÷ 100 · 가운데) — 실제 한계 0 | 농부 저울 ÷ 실제(평균) 가운데 | 피커가 어부를 고른 날 | 그 가운데 실제 한 명 더 값은 농부가 큰 몫 |')
P('|---|---|---|---|---|---|---|---|---|')
S1 = {}
for k in R:
    pt = [x for x in R[k]['pt'] if x[1] in FISHV[k]]
    pkm = {(x[0], x[1]): x[2] for x in R[k]['pk']}
    real = 0; cap = 0; rU = []; vCap = []; rF = []; pf = 0; pfF = 0
    for x in pt:
        d, i, cnt, g, o, w, e, L, per, nsp = x
        nf, nfi = cnt[0], cnt[1]
        raw, S = L[0], L[1]
        if nfi > 0 and (e[1] or 0) > 0: real += 1
        capd = S is not None and raw is not None and raw >= S and nfi > 0
        if capd: cap += 1
        # 실제 한계 ÷ 평균(어부)
        mr = None
        if nfi > 0 and raw and raw > 0:
            u = raw / nfi; Sx = S if S is not None else float('inf')
            mr = (min(Sx, raw + u) - min(Sx, raw)) / (min(Sx, raw) / nfi)
        fishV = o[1]; farmV = o[0]
        realFish = fishV * mr if (fishV is not None and mr is not None) else None
        if not capd and mr and mr > 0 and fishV: rU.append(1 / mr)
        if capd and fishV: vCap.append(fishV / per)
        if nf > 0 and farmV and (e[0] or 0) > 0 and w[0]: rF.append(farmV / ((e[0] / nf) * w[0] * per))
        if pkm.get((d, i)) == 'fisher':
            pf += 1
            if realFish is not None and farmV is not None and farmV > realFish: pfF += 1
    S1[k] = dict(rU=rU, pf=pf, pfF=pfF, n=len(pt), cap=cap)
    P(f'| {k} | {len(pt):,} | {pct(real, len(pt))} | {pct(cap, len(pt))} | {q(rU)} | {q(vCap)} | {q(rF)} | {pf:,} | {pfF:,} ({pct(pfF, pf)}) |')
# 값(ctx.w) 비교
P('\n어촌 값(`ctx.w` · 피커가 읽은 값 · 가운데): ' + ' · '.join(f'{k} 곡식 food {q([x[5][0] for x in R[k]["pt"] if x[1] in FISHV[k]])} · 물고기 fish {q([x[5][1] for x in R[k]["pt"] if x[1] in FISHV[k]])}' for k in R))
P('\n어촌 저울 값 ÷ 100(가운데 · 농부 · 어부): ' + ' · '.join(f'{k} {q([x[4][0]/x[8] for x in R[k]["pt"] if x[1] in FISHV[k] and x[4][0]])} · {q([x[4][1]/x[8] for x in R[k]["pt"] if x[1] in FISHV[k] and x[4][1]])}' for k in R))
P('\n어촌 피커가 고른 일(마을-날): ' + ' · '.join(f'{k} ' + ', '.join(f'{j} {c}' for j, c in C.Counter(x[2] for x in R[k]['pk'] if x[1] in FISHV[k]).most_common(6)) for k in R))

# ── 표 1-나 — 피커가 어느 길로 골랐나(어촌) · 기근 문(곳간 < 30날치 · `foodOpts` 땅 식) ↔ 실현 배분 ──
P('\n## 표 1-나 — 어촌 피커의 길: 기근 문(`pickDeficitJob_rational` 8631 `foodOpts` = 비옥 × 1.5 · 물 × 1.2 · 사냥 × 0.7 · 채집 × 0.25 — 값 · 실현 · 상한 없음) ↔ 실현 배분(`allocRealCandidates`)\n')
P('| 팔 | 어촌 피커 부름 | 실현 배분을 거친 몫 | 곳간 < 30날치(기근 문 안)인 부름 몫 | 어부를 고른 부름 · 그 가운데 실현 배분 밖(기근 문 · 다른 문) | 실현 배분 밖에서 어부를 고른 날 상한이 무는(raw ≥ S) 몫 | 농부→어부 전환이 실현 배분 밖에서 고른 날 |')
P('|---|---|---|---|---|---|---|')
for k in R:
    pk = [x for x in R[k]['pk'] if x[1] in FISHV[k]]
    if not pk or len(pk[0]) < 11: P(f'| {k} | {len(pk):,} | (칸 없음) | | | | |'); continue
    via = sum(1 for x in pk if x[10]); fam = sum(1 for x in pk if x[9] is not None and x[9] < 30)
    fi = [x for x in pk if x[2] == 'fisher']; fiN = [x for x in fi if not x[10]]
    capN = sum(1 for x in fiN if x[3] is not None and x[4] is not None and x[3] >= x[4] and x[5] > 0)
    pkm = {}
    for x in pk: pkm.setdefault((x[0], x[1]), []).append(x)
    sw = [x for x in R[k]['swl'] if x[1] in FISHV[k] and x[3] == 'farmer' and x[4] == 'fisher']
    swN = sum(1 for x in sw if any(y[2] == 'fisher' and not y[10] for y in pkm.get((x[0], x[1]), [])))
    P(f'| {k} | {len(pk):,} | {pct(via, len(pk))} | {pct(fam, len(pk))} | {len(fi):,} · {len(fiN):,} ({pct(len(fiN), len(fi))}) | {pct(capN, len(fiN))} | {swN} / {len(sw)} |')
P('\n셈만(표 5-나 · 기근 문이 어부 칸에 상한을 태운 한 명 더(물 × 1.2 × 한계 ÷ 평균)를 읽었다면 · 세계 되먹임 없음):')
for k in R:
    pk = [x for x in R[k]['pk'] if x[1] in FISHV[k] and x[2] == 'fisher' and len(x) >= 11 and not x[10]]
    if not pk: continue
    flip = 0
    for x in pk:
        raw, S, nfi, nfa, wat, fert = x[3], x[4], x[5], x[6], x[7], x[8]
        if nfi > 0 and raw and raw > 0:
            u = raw / nfi; Sx = S if S is not None else float('inf'); mr = (min(Sx, raw + u) - min(Sx, raw)) / (min(Sx, raw) / nfi)
        else: mr = 1
        if (fert or 0) * 1.5 > (wat or 0) * 1.2 * mr: flip += 1
    sw = [x for x in R[k]['swl'] if x[1] in FISHV[k] and x[3] == 'farmer' and x[4] == 'fisher']
    P(f'- {k}: 실현 배분을 안 거친(대개 기근 문) 어부 고름 {len(pk):,} 가운데 농부가 이기는 날 {flip:,}({pct(flip, len(pk))}) · 농부→어부 전환 {len(sw)} 에 같은 몫을 걸면 약 {round(len(sw) * flip / max(1, len(pk)))} 번이 안 일어난다')
# ── 표 3 ──
P('\n## 표 3 — 농부 → 어부로 옮긴 사람(전체 · 어촌) · 앞뒤 30날 그 마을\n')
P('| 팔 | 날 | 농부→어부(어촌) | 어부→농부(어촌) | 그 마을 앞 30날 → 뒤 30날: 곡식 거둠/날 · 물고기 거둠/날 · 곳간 날치(가운데) | 같은 사람이 뒤에 농부로 되돌림(60날 안) |')
P('|---|---|---|---|---|---|')
for k in R:
    VD = {(r[0], r[1]): r for r in R[k]['vd']}
    sw = R[k]['swl']
    def win(i, d0, d1, col):
        xs = [VD[(d, i)] for d in range(d0, d1) if (d, i) in VD]
        if not xs: return None
        if col == 'sd': return st.median(r[3] / r[2] for r in xs if r[2] > 0) if any(r[2] > 0 for r in xs) else None
        return sum(r[col] for r in xs) / len(xs)
    for a, b in ((1, 50), (51, 100), (101, 150), (151, 200), (1, 200)):
        ff = [x for x in sw if a <= x[0] <= b and x[3] == 'farmer' and x[4] == 'fisher' and x[1] in FISHV[k]]
        bf = [x for x in sw if a <= x[0] <= b and x[3] == 'fisher' and x[4] == 'farmer' and x[1] in FISHV[k]]
        g0 = [win(x[1], x[0] - 30, x[0], 14) for x in ff]; g1 = [win(x[1], x[0] + 1, x[0] + 31, 14) for x in ff]
        f0 = [win(x[1], x[0] - 30, x[0], 15) for x in ff]; f1 = [win(x[1], x[0] + 1, x[0] + 31, 15) for x in ff]
        s0 = [win(x[1], x[0] - 30, x[0], 'sd') for x in ff]; s1 = [win(x[1], x[0] + 1, x[0] + 31, 'sd') for x in ff]
        md = lambda a_: f'{st.median([v for v in a_ if v is not None]):.3g}' if any(v is not None for v in a_) else '—'
        rev = sum(1 for x in ff if any(y[2] == x[2] and y[3] == 'fisher' and y[4] == 'farmer' and x[0] < y[0] <= x[0] + 60 for y in sw))
        P(f'| {k} | {a} – {b} | {len(ff)} | {len(bf)} | {md(g0)} → {md(g1)} · {md(f0)} → {md(f1)} · {md(s0)} → {md(s1)} | {rev} |')
    needs = C.Counter(x[5] for x in sw if x[3] == 'farmer' and x[4] == 'fisher' and x[1] in FISHV[k])
    P(f'| {k} | 농부→어부 그날 피커의 need | {dict(needs)} | | | |')
# ── 표 4 ──
P('\n## 표 4 — 곡식 짐 깔때기(캐러밴 고리 한 바퀴 = 마을 하나의 출발 시도)\n')
P('| 팔 | 고리 | 곡식 수출 후보가 있는 고리(보내는 쪽이 내놓음) · 곡식 남는 양 합 | 곡식 다리(받는 곳 × 품목) | 남는 값 > 0 인 곡식 다리 | 맨 위 다리가 곡식 | 곡식이 떠남 |')
P('|---|---|---|---|---|---|---|')
for k in R:
    fc = R[k]['fc']
    a = sum(1 for x in fc if x[2] > 0); sp = sum(x[3] for x in fc)
    P(f'| {k} | {len(fc):,} | {a:,} ({pct(a, len(fc))}) · {sp:,.0f} | {sum(x[5] for x in fc):,} | {sum(x[6] for x in fc):,} ({pct(sum(x[6] for x in fc), sum(x[5] for x in fc))}) | {sum(x[7] for x in fc):,} | {sum(x[8] for x in fc):,} |')
# 받던 마을 15 — ⓘ 순유입 > 0
if 'ⓘ' in R:
    def net(k):
        n = C.Counter()
        for x, u, y in zip(R[k]['it'], R[k]['it2'], R[k]['it3']):
            if x[3] and (y[6] or 0) > 0: n[x[4]] += u * y[6]; n[x[1]] -= u * y[6]
        return n
    NI = net('ⓘ'); RECV = {i for i, v in NI.items() if v > 0}
    P(f'\n받던 마을(ⓘ 식량 순유입 > 0) {len(RECV)}곳 — 그곳으로 가는 곡식 다리(legs · 낱개 값은 φ 로 나눔 = 식량 1 단위 값):')
    P('| 팔 | 곡식 다리 | 남는 값 > 0 몫 | 보내는 값 ÷ φ 가운데 | 받는 값 ÷ φ 가운데 | 운반비 ÷ φ 가운데 |')
    P('|---|---|---|---|---|---|')
    for k in R:
        L = [x for x in R[k]['legs'] if x[2] in RECV]
        if not L: P(f'| {k} | 0 | | | | |'); continue
        P(f'| {k} | {len(L):,} | {pct(sum(1 for x in L if x[12] > 0), len(L))} | {q([x[6]/x[5] for x in L if x[5]])} | {q([x[7]/x[5] for x in L if x[5]])} | {q([x[9]/x[5] for x in L if x[5]])} |')
    P('\n모든 곡식 다리: ' + ' · '.join(f'{k} {len(R[k]["legs"]):,} 다리 · 남는 값 > 0 {pct(sum(1 for x in R[k]["legs"] if x[12] > 0), len(R[k]["legs"]))} · 보내는 값/φ {q([x[6]/x[5] for x in R[k]["legs"] if x[5]])} · 받는 값/φ {q([x[7]/x[5] for x in R[k]["legs"] if x[5]])}' for k in R))
# ── 표 5 셈 ──
P('\n## 표 5 — 셈만: 피커가 실제 한 명 더의 값을 읽었다면(ⓙ · 어촌 · 세계 되먹임 없음)\n')
for k in R:
    pt = {(x[0], x[1]): x for x in R[k]['pt'] if x[1] in FISHV[k]}
    flip = 0; tot = 0; flipTo = C.Counter()
    for xx in R[k]["pk"]:
        d, i, pick = xx[0], xx[1], xx[2]
        if i not in FISHV[k] or pick != 'fisher': continue
        x = pt.get((d, i))
        if not x: continue
        tot += 1
        cnt, o, L = x[2], x[4], x[7]
        nfi = cnt[1]; raw, S = L[0], L[1]
        if nfi > 0 and raw and raw > 0:
            u = raw / nfi; Sx = S if S is not None else float('inf')
            mr = (min(Sx, raw + u) - min(Sx, raw)) / (min(Sx, raw) / nfi)
        else: mr = 1
        rf = (o[1] or 0) * mr
        alts = [(o[j], ['farmer', 'fisher', 'hunter', 'forager'][j]) for j in (0, 2, 3) if o[j] is not None]
        best = max(alts) if alts else (0, None)
        if best[0] > rf: flip += 1; flipTo[best[1]] += 1
    sw = [x for x in R[k]['swl'] if x[1] in FISHV[k] and x[3] == 'farmer' and x[4] == 'fisher']
    P(f'- {k}: 피커가 어부를 고른 어촌 마을-날 {tot:,} 가운데 실제 한계로 다시 매기면 다른 일이 이기는 날 {flip:,}({pct(flip, tot)} · {dict(flipTo)}) · 그 판의 농부→어부 전환 {len(sw)}번')
open(f'{DD}/표.md', 'w').write('\n'.join(out) + '\n'); print('\n'.join(out))

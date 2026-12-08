# T1687 표 — off_raw.json · on_raw.json(probe.js) → 표.md
import json, sys, statistics as st, collections as C
D = sys.argv[1] if len(sys.argv) > 1 else '/tmp/t1687'
R = {k: json.load(open(f'{D}/{k}_raw.json')) for k in ('off', 'on')}
M = {k: json.load(open(f'{D}/{k}.json')) for k in ('off', 'on')}
GRAIN = {'food', 'wheat', 'rice', 'barley', 'millet', 'cooked_food'}
TAU = 0.03
out = []; P = out.append
def q(x):
    x = sorted(x); n = len(x)
    if not n: return '—'
    f = lambda p: x[min(n - 1, int(p * (n - 1) + 0.5))]
    return f'{f(.5):.3g} ({f(.25):.3g} ~ {f(.75):.3g})'
def med(x): return st.median(x) if x else float('nan')
def pct(a, b): return f'{100*a/b:.1f} %' if b else '—'
P('# T1687 표 — 시드 1020 × 200날 · `T1545_JOB_SCALE=2` · `T1452_SHADOW=1`(장부만 곁에서) · 끔 ↔ 켬(`T1649_PRICE_FLOW=1`)\n')
for k in ('off', 'on'):
    b = M[k]['base']; P(f'- {k}: 인구 {b["pop"]} · 굶어 죽음 {M[k]["fdDeadTot"]} · 교역 {b["trades"]}')
# ② 곡식 다리 항
P('\n## ② 곡식 다리 항(다리 = 고리 차례 하나의 (파는 마을 · 받는 마을 · 곡식 품목) · 값 ÷ 기준 · 기준 = 식량 1 단위 값 1 × 품목 식량 환산 φ) — 가운데 (사분위)\n')
alld = sorted(l[4] for k in R for l in R[k]['legs'])
c1, c2 = alld[len(alld) // 3], alld[2 * len(alld) // 3]
P(f'거리 띠(두 판 다리 합친 삼분위): 가까움 ≤ {c1:.0f} · 가운데 ≤ {c2:.0f} · 멂 > {c2:.0f}(econ 단위 · 왕복 날 = 2 × 거리 ÷ 걸음)\n')
P('| 판 · 띠 | 다리 수 | 받는 값(앞날 · 신선도 뒤) | 받는 곳 그림자값 | 파는 값 | 값 차 | 걸음 값 | 손실 몫 | 남는 값 > 0 |'); P('|---|---|---|---|---|---|---|---|---|')
LEG = {}
for k in ('off', 'on'):
    for band, (lo, hi) in [('가까움', (-1, c1)), ('가운데', (c1, c2)), ('멂', (c2, 1e18)), ('모두', (-1, 1e18))]:
        L = [l for l in R[k]['legs'] if lo < l[4] <= hi and l[5] > 0]
        LEG[(k, band)] = L
        P(f'| {k} · {band} | {len(L):,} | {q([l[8]/l[5] for l in L])} | {q([l[7]/l[5] for l in L])} | {q([l[6]/l[5] for l in L])} | {q([(l[8]-l[6])/l[5] for l in L])} | {q([l[9]/l[5] for l in L])} | {q([l[10] for l in L])} | {pct(sum(1 for l in L if l[12] > 0), len(L))} |')
# ③ 굶는 받는 곳
P('\n## ③ 굶는 받는 곳 — 켬 판에서 곳간 식량 환산 < 인구 × 1 이고 그날 그 마을로 오는 곡식 다리가 모두 남는 값 ≤ 0 인 마을-날\n')
VD = {}
for k in ('off', 'on'):
    for r in R[k]['vd']: VD[(k, r[0], r[1])] = r
Ls = C.defaultdict(list)
for l in R['on']['legs']: Ls[(l[0], l[2])].append(l)
S806 = []
for (k, d, i), r in VD.items():
    if k != 'on' or r[2] <= 0 or r[3] < 0 or r[3] >= r[2]: continue
    ls = Ls.get((d, i))
    if ls and all(l[12] <= 0 for l in ls): S806.append((d, i))
starv = sum(1 for (k, d, i), r in VD.items() if k == 'on' and r[2] > 0 and 0 <= r[3] < r[2])
P(f'굶는 마을-날 {starv:,} · 그 가운데 곡식 다리가 있고 모두 남는 값 ≤ 0 인 날 **{len(S806):,}**(T1678 의 806 과 같은 정의 — 이웃 하나라도 남는 값 > 0 이면 뺌)\n')
rows = [VD[('on', d, i)][18] for d, i in S806 if VD[('on', d, i)][18]]
cols = 'Tc Ss Sf m e adj cl pg pgA clA ledIn ledCv pgB clB sh pgC clC rt pOld clOld tOld sOld bOld'.split()
I = {c: j for j, c in enumerate(cols)}
def col(rs, c): return [r[I[c]] for r in rs if r[I[c]] is not None]
P('| 칸(받는 곳 · 식 안 값 · T = 30) | 가운데 (사분위) |'); P('|---|---|')
P(f'| T 동안 쓸 양 Tc = 인구 × 1 × 30 | {q(col(rows, "Tc"))} |')
P(f'| T 뒤 곳간(식량 환산 · 썩음 뺌) | {q(col(rows, "Ss"))} |')
P(f'| T 동안 듦 = 어제 제 산출(`_t1649Y` = tickVillage 의 그날 생산) × 30 | {q(col(rows, "Sf"))} |')
P(f'| 듦 ÷ (곳간 + 듦) | {q([r[I["Sf"]] / (r[I["Ss"]] + r[I["Sf"]]) for r in rows if r[I["Ss"]] + r[I["Sf"]] > 0])} |')
P(f'| 비 Tc ÷ (곳간 + 듦) | {q([r[I["Tc"]] / max(1e-9, r[I["Ss"]] + r[I["Sf"]]) for r in rows])} |')
P(f'| 탄력 e | {q(col(rows, "e"))} |')
P(f'| 곡식 식단 몫 m_grain | {q(col(rows, "m"))} |')
P(f'| 값 ÷ 기준(곡식 식량 1 단위 = m × 비^e) | {q(col(rows, "pg"))} |')
P(f'| 상한 닿음 · 바닥 닿음 | {pct(sum(1 for r in rows if r[I["cl"]] == 1), len(rows))} · {pct(sum(1 for r in rows if r[I["cl"]] == -1), len(rows))} |')
P(f'| (견줄 줄) 같은 날 옛 꼴 food 값 ÷ 기준 · 상한 닿음 | {q([r[I["pOld"]] / (r[I["bOld"]] or 1) for r in rows])} · {pct(sum(1 for r in rows if r[I["clOld"]] == 1), len(rows))} |')
# 파는 곳 — 그 날 그 받는 곳으로 온 다리 가운데 남는 값이 가장 큰 것의 파는 곳
sel = []; need = []; gap = []
for d, i in S806:
    ls = Ls[(d, i)]; b = max(ls, key=lambda l: l[12])
    r = VD.get(('on', d, b[1]))
    if r and r[18]: sel.append(r[18])
    reqs = [((l[6] * (1 + TAU) + l[9]) / ((1 - TAU) * (1 - l[10]))) / l[8] for l in ls if l[8] > 0]
    if reqs: need.append(min(reqs))
    gap.append(b)
P(f'\n파는 곳(그 받는 곳으로 온 다리 가운데 남는 값이 가장 큰 다리의 파는 마을 · 같은 칸): 곳간 {q(col(sel, "Ss"))} · 듦 {q(col(sel, "Sf"))} · 비 {q([r[I["Tc"]] / max(1e-9, r[I["Ss"]] + r[I["Sf"]]) for r in sel])} · 값 ÷ 기준 {q(col(sel, "pg"))} · 바닥 닿음 {pct(sum(1 for r in sel if r[I["cl"]] == -1), len(sel))}')
P(f'\n그 가장 좋은 다리: 받는 값 ÷ 기준 {q([l[8]/l[5] for l in gap])} · 파는 값 ÷ 기준 {q([l[6]/l[5] for l in gap])} · 걸음 값 ÷ 기준 {q([l[9]/l[5] for l in gap])} · 손실 몫 {q([l[10] for l in gap])} · 거리 {q([l[4] for l in gap])}')
P(f'\n**남는 값 0 에 필요한 받는 값 = (파는 값 × (1 + 세) + 걸음 값) ÷ ((1 − 세)(1 − 손실)) ÷ 실제 받는 값**(받는 곳으로 온 다리 가운데 가장 가까운 것): 가운데 **{med(need):.3g} 배** (사분위 {q(need)})')
# ④ 후보
P('\n## ④ 후보 — 받는 값만 바꿔 같은 다리 목록을 다시 고름(원자료 위 · 차례마다 한 번 · 뒤따르는 날은 안 바뀜 · 켬 판)\n')
P('㉮ 듦 = 앞날 장부(T1452 · 밭 익을 것 + 지난 해 같은 날 흐름 + 길 위 짐)가 내다본 30날 들어올 것 · ㉯ 쓸 양 × (1 + 어제 못 먹은 몫 ÷ 어제 먹을 양) · ㉰ T = 그 마을 이웃 왕복 날 수 가운데(쓸 양 · 썩음 · 듦 모두 그 T) · ㉱ 옛 꼴(끔 식) 값\n')
IT = R['on']['it']
S8 = set(S806)
names = ['㉮ 장부 듦', '㉯ 못 먹은 몫', '㉰ T = 왕복', '㉱ 옛 꼴']
pcol = ['pgA', 'pgB', 'pgC', None]
# 뛴 날 — 마을별 날 이어 그 후보의 곡식 값이 하루 두 배 넘게
def jumps(getter):
    by = C.defaultdict(list)
    for (k, d, i), r in VD.items():
        if k == 'on' and r[18]: 
            v = getter(r[18])
            if v is not None and v > 0: by[i].append((d, v))
    j = 0
    for xs in by.values():
        xs.sort()
        for (d0, a), (d1, b) in zip(xs, xs[1:]):
            if d1 == d0 + 1 and (b / a > 2 or a / b > 2): j += 1
    return j
P('| 후보 | 806날 가운데 곡식 짐이 그 마을로 떠나는 날 | 모든 받는 곳 곡식이 이긴 차례 · 떠난 차례 | 떠난 짐 몫 곡식 · 나무 | 곡식 값 하루 두 배 넘게 뛴 마을-날 | 상한 닿은 마을-날 |'); P('|---|---|---|---|---|---|')
base_j = jumps(lambda r: r[I['pg']])
cnt0 = C.Counter(); tot0 = 0
for x in IT:
    if x[3]: 
        pass
P(f'| 지금(켬) | 0 | {sum(1 for x in IT if x[2] in GRAIN):,} · {sum(1 for x in IT if x[2] in GRAIN and x[3]):,} | — | {base_j:,} | {sum(1 for (k,d,i),r in VD.items() if k=="on" and r[18] and r[18][I["cl"]]==1):,} |')
for ci in range(4):
    o = 6 + ci * 4
    hit = set()
    for x in IT:
        if x[o] in GRAIN and x[o + 1] and (x[0], x[o + 2]) in S8: hit.add((x[0], x[o + 2]))
    win = sum(1 for x in IT if x[o] in GRAIN); lau = sum(1 for x in IT if x[o] in GRAIN and x[o + 1])
    sh = C.Counter(); n = 0
    for x in IT:
        if x[o + 1]: sh['곡식' if x[o] in GRAIN else x[o]] += x[o + 3]; n += x[o + 3]
    if pcol[ci]: j = jumps(lambda r, c=pcol[ci]: r[I[c]]); capn = sum(1 for (k,d,i),r in VD.items() if k=="on" and r[18] and r[18][I[{'pgA':'clA','pgB':'clB','pgC':'clC'}[pcol[ci]]]]==1)
    else: j = jumps(lambda r: r[I['pOld']] / (r[I['bOld']] or 1)); capn = sum(1 for (k,d,i),r in VD.items() if k=="on" and r[18] and r[18][I["clOld"]]==1)
    P(f'| {names[ci]} | **{len(hit):,}** / {len(S806):,} | {win:,} · {lau:,} | {pct(sh["곡식"], n)} · {pct(sh["wood"], n)} | {j:,} | {capn:,} |')
P(f'\n(견줄 줄) 끔 판 곡식 값 하루 두 배 넘게 뛴 마을-날(옛 꼴 · 끔 세계): {jumps.__call__ if False else ""}')
offj = C.defaultdict(list)
for (k, d, i), r in VD.items():
    if k == 'off' and r[18]: offj[i].append((d, r[18][I['pOld']]))
jo = 0
for xs in offj.values():
    xs.sort()
    for (d0, a), (d1, b) in zip(xs, xs[1:]):
        if d1 == d0 + 1 and a > 0 and b > 0 and (b / a > 2 or a / b > 2): jo += 1
out[-1] = f'\n(견줄 줄) 끔 판의 옛 꼴 food 값이 하루 두 배 넘게 뛴 마을-날: {jo:,}'
# ㉮ 장부 듦 vs 지금 듦
P(f'\n- 806날 받는 곳의 듦: 지금(어제 산출 × 30) {q(col(rows, "Sf"))} ↔ ㉮ 장부 30날 들어올 것 {q(col(rows, "ledIn"))}(그 가운데 길 위 짐 ⓒ {q(col(rows, "ledCv"))}) · ㉯ 쓸 양 배수 {q(col(rows, "sh"))} · ㉰ 왕복 날 {q(col(rows, "rt"))}')
P(f'- 806날 받는 곳 값 ÷ 기준: 지금 {q(col(rows, "pg"))} · ㉮ {q(col(rows, "pgA"))} · ㉯ {q(col(rows, "pgB"))} · ㉰ {q(col(rows, "pgC"))} · ㉱ {q([r[I["pOld"]] / (r[I["bOld"]] or 1) for r in rows])}')
# ⑤ 광산6
P('\n## ⑤ 광산6 — 끔 ↔ 켬 50날 묶음(가운데 · 산출은 식량 환산 합)\n')
def vrows(k, name):
    i = R[k]['vName'].index(name); return sorted((r for (kk, d, ii), r in VD.items() if kk == k and ii == i), key=lambda r: r[0])
P('| 날 | 인구 끔 → 켬 | 출생(인구 차 + 죽음) 끔 → 켬 | 농부 | 어부 | 사냥 | 채집 | 나무꾼 | 광부 | 곡식 산출 | 물고기 | 고기 | 그 밖 먹을 것 |'); P('|---|---|---|---|---|---|---|---|---|---|---|---|---|')
A6, B6 = vrows('off', '광산6'), vrows('on', '광산6')
def births(rs):
    b = 0
    for p, x in zip(rs, rs[1:]): b += max(0, x[2] - p[2] + x[5])
    return b
for lo in range(0, 200, 50):
    a = [r for r in A6 if lo < r[0] <= lo + 50]; b = [r for r in B6 if lo < r[0] <= lo + 50]
    m2 = lambda rs, j: f'{med([r[j] for r in rs]):.0f}'
    s2 = lambda rs, j: f'{sum(r[j] for r in rs):,.0f}'
    P(f'| {lo+1}–{lo+50} | {m2(a,2)} → {m2(b,2)} | {births(a)} → {births(b)} | ' + ' | '.join(f'{m2(a,j)} → {m2(b,j)}' for j in range(8, 14)) + ' | ' + ' | '.join(f'{s2(a,j)} → {s2(b,j)}' for j in range(14, 18)) + ' |')
P(f'\n200날 산출 합 끔 → 켬: 곡식 {sum(r[14] for r in A6):,.0f} → {sum(r[14] for r in B6):,.0f} · 물고기 {sum(r[15] for r in A6):,.0f} → {sum(r[15] for r in B6):,.0f} · 고기 {sum(r[16] for r in A6):,.0f} → {sum(r[16] for r in B6):,.0f} · 그 밖 {sum(r[17] for r in A6):,.0f} → {sum(r[17] for r in B6):,.0f}')
# 직업 저울 값(광산6)
for k in ('off', 'on'):
    J = [j for j in R[k]['jobs'] if j[1] == '광산6']
    agg = C.defaultdict(list)
    for d, n, arr in J:
        for job, val in arr: agg[job].append(val)
    top = C.Counter()
    for d, n, arr in J:
        if arr: top[max(arr, key=lambda x: x[1])[0]] += 1
    P(f'- {k} 광산6 직업 저울(실현 배분 값 가운데 · 부른 {len(J)}번): ' + ' · '.join(f'{j} {med(v):.3g}' for j, v in sorted(agg.items(), key=lambda x: -med(x[1]))[:7]) + ' · 1등 횟수 ' + ' · '.join(f'{a} {b}' for a, b in top.most_common(4)))
open(f'{D}/표.md', 'w').write('\n'.join(out) + '\n'); print('\n'.join(out))

#!/usr/bin/env python3
# T1649 덧붙임 하나 — 같은 원자료(probe.js) 위에서: 지금 ↔ ㉯(열량 하나) ↔ 새 식(열량 값 × 식단 몫 m_g) ↔ 곁줄(m_g ∝ w_g ÷ s_g).
#   T = 목표의 날 수(30) — 쓸 양 · 댈 양을 같은 T 로: 댈 열량 = Σ φ (곳간 × (1 − DECAY_V2)^T + 그날 든 양 × T).
#   m_g ∝ w_g ÷ (w_g + s_g)(T86 효용 Σ w_g log(1 + x_g/x̄_g) 의 맞바꿈 비 · s_g = 댈 열량 몫) · Σ s_g m_g = 1. w_g = T86_W(기본 'ii' = 1/6).
#   쓰는 법: python3 mk_table2.py raw.json > 표2.md
import json, sys, math
from collections import defaultdict
D = json.load(open(sys.argv[1])); C = {c: i for i, c in enumerate(D['cols'])}
PHI = {'food': 1, 'wheat': .72, 'rice': .72, 'barley': .72, 'fish': 1, 'meat': 1, 'fruit': .4, 'vegetable': .4, 'mushroom': .3}
GRP = {'food': 'grain', 'wheat': 'grain', 'rice': 'grain', 'barley': 'grain', 'fish': 'fish', 'meat': 'meat', 'fruit': 'fruit', 'vegetable': 'veg', 'mushroom': 'forage'}
W = {g: 1 / 6 for g in ['grain', 'meat', 'fish', 'veg', 'fruit', 'forage']}
DEC = {'food': .001, 'wheat': .0012, 'rice': .0012, 'barley': .0012, 'fish': .0005, 'meat': .0005, 'fruit': .0015, 'vegetable': .0015, 'mushroom': .0015}
T = 30; ADJMIN = 0.01
rows = [r for r in D['rows'] if 'it' in r and 'food' in r['it']]
def q(a, f): a = sorted(a); return a[min(len(a) - 1, int(f * (len(a) - 1) + 0.5))] if a else float('nan')
def gm(xs): xs = [x for x in xs if x > 0]; return math.exp(sum(map(math.log, xs)) / len(xs)) if xs else float('nan')
res = defaultdict(list)   # (var, r) -> (v, d, price, foodprice)
stat = defaultdict(int); over = [0, 0]; feD = {}
for row in rows:
    it = row['it']; N = max(1, row['N'])
    fb, fe, ftgt, fmx = it['food'][C['base']], it['food'][C['e']], it['food'][C['target']], it['food'][C['maxAdj']]
    sup = {r: PHI[r] * (it[r][C['physical']] * (1 - DEC[r]) ** T + it[r][C['prod']] * T) for r in PHI if r in it}
    Scal = sum(sup.values()); feD[(row['v'], row['d'])] = sum(PHI[r] * it[r][C['physical']] for r in sup) / N
    sg = defaultdict(float)
    for r, x in sup.items(): sg[GRP[r]] += x
    s = {g: (sg[g] / Scal if Scal > 0 else 0) for g in W}
    raw = (ftgt / Scal) ** fe if Scal > 0 else float('inf'); pc = fb * raw
    if not (ADJMIN <= raw <= fmx): stat['열량 값이 하한 · 상한 밖'] += 1
    m = {g: W[g] / (W[g] + s[g]) for g in W}; nm = sum(s[g] * m[g] for g in W); m = {g: m[g] / nm for g in W}
    present = [g for g in W if s[g] > 0]; nw = sum(W[g] for g in present)
    m2 = {g: (W[g] / s[g] / nw if s[g] > 0 else None) for g in W}
    if any(s[g] == 0 for g in W): stat['곁줄 값 정의 안 됨(없는 군이 있는 마을-날)'] += 1
    # ㉯ 열량 하나(같은 T 로)
    for r in PHI:
        if r not in it: continue
        base, e, tgt, sEff, phys, mx, p0, prod, st = it[r]
        g = GRP[r]
        res[('now', r)].append((row['v'], row['d'], p0, it['food'][C['price']]))
        res[('pool', r)].append((row['v'], row['d'], PHI[r] * pc, pc))
        res[('new', r)].append((row['v'], row['d'], PHI[r] * pc * m[g], pc * m['grain']))
        if m2[g] is not None and m2['grain'] is not None: res[('side', r)].append((row['v'], row['d'], PHI[r] * pc * m2[g], pc * m2['grain']))
        Sa = phys * (1 - DEC[r]) ** T + prod * T
        if Sa > 0: res[('a30', r)].append((row['v'], row['d'], base * (tgt / Sa) ** e, fb * (ftgt / max(1e-12, it['food'][C['physical']] * (1 - DEC['food']) ** T + it['food'][C['prod']] * T)) ** fe))
        if tgt > 0 and abs(tgt - 0.6 * N) < 1e-6: stat['다양성 덧(0.6N) 이 목표인 품목-마을-날'] += 1
    # T86 배정 — 새 값으로 하루치를 군에 나눌 때 그날 곳간(열량)보다 더 먹으려는 군
    need = ftgt / T
    cand = {g: sum(PHI[r] * it[r][C['physical']] for r in PHI if r in it and GRP[r] == g) for g in W}
    cand = {g: x for g, x in cand.items() if x > 0}
    if cand:
        den = sum(W[g] / (pc * m[g]) for g in cand)
        for g, have in cand.items():
            over[1] += 1; over[0] += (need * (W[g] / (pc * m[g])) / den > have)
pv = defaultdict(list)
for (v, d), x in feD.items(): pv[v].append(x)
rank = sorted(pv, key=lambda v: sum(pv[v]) / len(pv[v])); STARVE, FULL = rank[:4], rank[-4:]
VARS = [('now', '지금'), ('pool', '㉯ 열량 하나(T=30)'), ('new', '새 식(열량 × m_g)'), ('side', '곁줄 m ∝ w ÷ s')]
print('# T1649 덧붙임 하나 — 표 다시(같은 원자료 · 새 판 0 · 시드 1020 · 150~199날 · 마을-날 %d)\n' % len(rows))
print('굶는 넷 %s · 배부른 넷 %s(1인 열량 곳간 기준 — 표.md 와 같음)\n' % (' · '.join(STARVE), ' · '.join(FULL)))
print('## 1. 품목 ÷ 식량 값 — 가운데 · 최대 · 하루 두 배 뜀\n')
print('| 품목 | ' + ' | '.join(n for _, n in VARS) + ' |'); print('|---|' + '---|' * len(VARS))
for r in ['fish', 'meat', 'fruit', 'vegetable', 'mushroom', 'wheat', 'rice', 'barley']:
    cells = []
    for var, _ in VARS:
        L = [x for x in res[(var, r)] if x[3] > 0]
        if not L: cells.append('–'); continue
        rat = [x[2] / x[3] for x in L]
        byv = defaultdict(dict)
        for (v, d, p, fp) in L: byv[v][d] = p
        n = j = 0
        for v, mm in byv.items():
            for d in mm:
                if d + 1 in mm and mm[d] > 0 and mm[d + 1] > 0: n += 1; j += max(mm[d], mm[d + 1]) / min(mm[d], mm[d + 1]) > 2
        cells.append('%.2f · 최대 %.3g · 뜀 %d %%' % (q(rat, .5), max(rat), 100 * j / n if n else 0))
    print('| %s | %s |' % (r, ' | '.join(cells)))
print('\n- ③ 확인 — ㉮ 를 같은 날 수(T=30)로 다시 셈: 고기 ÷ 식량 산술평균(고기 내는 마을-날) 22.8 → %.2f · 가운데 %.2f · 물고기 1.52 → %.2f' % (
    (lambda L: sum(L) / len(L))([x[2] / x[3] for x in res[('a30', 'meat')] if x[3] > 0 and x[2] > 0]),
    q([x[2] / x[3] for x in res[('a30', 'meat')] if x[3] > 0], .5),
    (lambda L: sum(L) / len(L))([x[2] / x[3] for x in res[('a30', 'fish')] if x[3] > 0])))
print('\n## 2. 굶는 넷 ÷ 배부른 넷 식량 값(기하평균)\n')
for var, n in VARS:
    a = gm([x[2] for x in res[(var, 'food')] if x[0] in STARVE]); b = gm([x[2] for x in res[(var, 'food')] if x[0] in FULL])
    print('- %s: %.3g ÷ %.3g = **%.2f**' % (n, a, b, a / b))
print('\n## 3. 굶는 넷의 품목 차례(열량 1 당 값 · 마을별)\n')
for var, n in VARS:
    print('**%s**' % n)
    for v in STARVE:
        L = defaultdict(list)
        for r in PHI:
            for x in res[(var, r)]:
                if x[0] == v: L[r].append(x[2] / PHI[r])
        order = sorted(L, key=lambda r: -gm(L[r]))
        # 그 마을에 없는 군(150~199날 댈 열량 0 인 날이 반 넘는 군)
        print('- %s: %s' % (v, ' > '.join('%s %.3g' % (r, gm(L[r])) for r in order)))
    print()
print('## 4. 그 마을에 없는 군이 가장 비싼가(새 식) — 마을-날마다 댈 열량 0 인 군의 m 이 가장 큰가\n')
ok = tot = 0
for row in rows:
    it = row['it']; sg = defaultdict(float)
    for r in PHI:
        if r in it: sg[GRP[r]] += PHI[r] * (it[r][C['physical']] * (1 - DEC[r]) ** T + it[r][C['prod']] * T)
    S = sum(sg.values())
    if not S: continue
    s = {g: sg[g] / S for g in W}; m = {g: W[g] / (W[g] + s[g]) for g in W}
    absent = [g for g in W if s[g] == 0]
    if absent: tot += 1; ok += all(m[a] >= max(m.values()) - 1e-12 for a in absent)
print('- 없는 군이 있는 마을-날 %d 가운데 그 군이 가장 비싼 날 %d\n' % (tot, ok))
print('## 5. 셈\n')
for k, x in stat.items(): print('- %s: %d' % (k, x))
print('- 새 값으로 T86 배정을 하면 그날 곳간(열량)보다 더 먹으려는 군-날: %d / %d (%.1f %%)' % (over[0], over[1], 100 * over[0] / max(1, over[1])))
print('- 식이 주는 끝: m_g ÷ m_grain ≤ (w + s_grain) ÷ w = 1 + 6 s_grain ≤ 7 → 물고기 · 고기 ÷ 식량(φ 1) 최대 7')

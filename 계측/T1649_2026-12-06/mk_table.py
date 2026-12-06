#!/usr/bin/env python3
# T1649 할 일 1 — 날마다 값표: 지금 ↔ ㉮ 흐름(곳간 + 썩기 전까지 들어올 흐름) ↔ ㉯ ㉮ + 먹을 것끼리 열량 갈음. 판 원자료(probe.js) 위에서 식만 댄다.
#   쓰는 법: python3 mk_table.py raw.json > 표.md
import json, sys, math
from collections import defaultdict
D = json.load(open(sys.argv[1]))
IT = D['items']; C = {c: i for i, c in enumerate(D['cols'])}
PHI = {'food': 1, 'wheat': .72, 'rice': .72, 'barley': .72, 'fish': 1, 'meat': 1, 'fruit': .4, 'vegetable': .4, 'mushroom': .3}   # storageFoodPer(v1)
SHELF = {'food': 180, 'wheat': 180, 'rice': 180, 'barley': 180, 'fish': 2.5, 'meat': 2.5, 'fruit': 6, 'vegetable': 6, 'mushroom': 6}   # server/spoil.js SHELF_DAYS
DECAY = {'food': .001, 'wheat': .0012, 'rice': .0012, 'barley': .0012, 'fish': .0005, 'meat': .0005, 'fruit': .0015, 'vegetable': .0015, 'mushroom': .0015, 'wood': .0003, 'tool': .0005}   # v2 DECAY_V2
ADJMIN = 0.01
def pr(base, e, tgt, s, mx):
    s = max(s, 1e-12)
    return base * max(ADJMIN, min(mx, (tgt / s) ** e)), base * (tgt / s) ** e   # (자른 값 · 안 자른 값)
rows = [r for r in D['rows'] if 'it' in r]
H = {}
H['w'] = lambda r: min(SHELF.get(r, 30.0), 30.0)   # 목표가 서는 30날 창 안에서 썩기 전에 들어올 몫만(먹을 것 = spoil.js 보관일 · 안 썩는 것 = 30날 창 끝까지)
out = defaultdict(list)   # (variant, item) -> [(v, d, price, foodprice, capHit, floorHit, N, fe)]
feD = {}
for row in rows:
    it = row['it']
    if 'food' not in it: continue
    fe = sum(it[r][C['physical']] * PHI[r] for r in PHI if r in it)
    feD[(row['v'], row['d'])] = fe / max(1, row['N'])
    for var in ('now', 'a_w', 'b_w'):
        P = {}
        for r, x in it.items():
            base, e, tgt, sEff, phys, mx, p0, prod, st = x
            if var == 'now': P[r] = (p0, p0 >= base * mx * 0.999, sEff <= 0.1001); continue
            h = H[var[2:]](r)
            S = phys + prod * h
            if not (S > 0): P[r] = (None, False, False); continue   # 만들지도 · 갖지도 않는 품목 — 따로 센다
            p, raw = pr(base, e, tgt, S, float('inf'))   # ㉮ 상한 걷음 · 바닥(0.1) 걷음 — 남은 하한은 ADJMIN(아래 표에 몫)
            P[r] = (p, False, False)
        if var.startswith('b'):
            h = H[var[2:]]
            Tcal = it['food'][C['target']]   # 식량 목표(식량 단위 = 열량)
            Scal = sum(PHI[r] * (it[r][C['physical']] + it[r][C['prod']] * h(r)) for r in PHI if r in it)
            pc0 = None
            fb, fe_ = it['food'][0], it['food'][1]
            pc = fb * max(ADJMIN, (Tcal / max(Scal, 1e-12)) ** fe_)
            for r in PHI:
                if r in it: P[r] = (PHI[r] * pc, False, False)   # 갖지 않은 먹을 것도 열량 값(이웃 · 다른 먹을 것과 갈음)
        fp = P['food'][0]
        for r, (p, ch, fh) in P.items():
            if p is None: out[(var, r, 'none')].append(1); continue
            out[(var, r)].append((row['v'], row['d'], p, fp, ch, fh, row['N'], feD[(row['v'], row['d'])]))
# 굶는 마을: 150~200날 1인당 열량 곳간 평균 가장 낮은 넷 · 배부른 넷
pv = defaultdict(list)
for (v, d), x in feD.items(): pv[v].append(x)
rank = sorted(pv, key=lambda v: sum(pv[v]) / len(pv[v]))
STARVE, FULL = rank[:4], rank[-4:]
VARS = [('now', '지금'), ('a_w', '㉮ 곳간 + 썩기 전 흐름(30날 창)'), ('b_w', '㉯ ㉮ + 열량 갈음')]
def gm(xs): xs = [x for x in xs if x > 0]; return math.exp(sum(map(math.log, xs)) / len(xs)) if xs else float('nan')
print('# T1649 할 일 1 — 값표 지금 ↔ ㉮ ↔ ㉯ (시드 1020 · 켬 2 · T1637 고친 판 · 150~199날 · 날마다 · 먹기 뒤 · 썩기 앞)\n')
print('마을 %d · 마을-날 %d · 굶는 넷(1인 열량 곳간 최저) %s · 배부른 넷 %s\n' % (len(pv), len(feD), ' · '.join(STARVE), ' · '.join(FULL)))
print('## 1. 품목 값 ÷ 식량 값 (마을-날 기하평균) · 상한 · 바닥 붙은 몫(지금만) · 하루에 두 배 넘게 뛴 마을-날 몫\n')
print('| 품목 | ' + ' | '.join(n for _, n in VARS) + ' |'); print('|---|' + '---|' * len(VARS))
jump = {}
for r in IT:
    cells = []
    for var, _ in VARS:
        L = out.get((var, r), [])
        if not L: cells.append('–'); continue
        rat = gm([p / fp for (_, _, p, fp, *_ ) in L if fp > 0])
        s = '%.2f' % rat
        if var == 'now': s += ' · 상한 %d %% · 바닥 %d %%' % (100 * sum(x[4] for x in L) / len(L), 100 * sum(x[5] for x in L) / len(L))
        # 하루 두 배 넘게 뜀
        byv = defaultdict(dict)
        for (v, d, p, *_ ) in L: byv[v][d] = p
        n = j = 0
        for v, m in byv.items():
            for d in m:
                if d + 1 in m and m[d] > 0 and m[d + 1] > 0: n += 1; j += (max(m[d], m[d + 1]) / min(m[d], m[d + 1]) > 2)
        s += ' · 뜀 %d %%' % (100 * j / n if n else 0)
        cells.append(s)
    print('| %s | %s |' % (r, ' | '.join(cells)))
print('\n산술평균(그 품목을 내는 마을-날만 — 그날 든 양 > 0 · T1637 의 38.9 · 15.5 와 같은 꼴):\n')
prodset = {(row['v'], row['d'], r) for row in rows for r, x in row['it'].items() if x[C['prod']] > 0}
for r in ['fish', 'meat', 'fruit', 'vegetable', 'wood']:
    cells = []
    for var, n in VARS:
        L = [x for x in out.get((var, r), []) if (x[0], x[1], r) in prodset and x[3] > 0]
        cells.append('%s %.2f(최대 %.3g · n %d)' % (n, sum(x[2] / x[3] for x in L) / len(L), max(x[2] / x[3] for x in L), len(L)) if L else n + ' –')
    print('- %s: %s' % (r, ' · '.join(cells)))
print('\n그 마을이 만들지도 갖지도 않는 품목(곳간 0 · 흐름 0)의 마을-날 수(㉮ 에서 값이 정의 안 됨 — 지금은 바닥 0.1 이 값을 만든다): ' + ' · '.join('%s %d' % (r, len(out.get(('a_w', r, 'none'), []))) for r in IT))
print('\n## 2. 굶는 넷 ↔ 배부른 넷 — 먹을 것 값(식량 단위 값 · 기하평균) — 굶는 쪽이 여전히 비싼가 · 품목 차례\n')
for grp, G in (('굶는 넷', STARVE), ('배부른 넷', FULL)):
    print('### ' + grp); print('| 품목 | ' + ' | '.join(n for _, n in VARS) + ' |'); print('|---|' + '---|' * len(VARS))
    for r in ['food', 'wheat', 'fish', 'meat', 'fruit', 'vegetable', 'wood', 'tool', 'salt']:
        cells = []
        for var, _ in VARS:
            L = [x for x in out.get((var, r), []) if x[0] in G]
            cells.append('%.3g' % gm([x[2] for x in L]) if L else '–')
        print('| %s | %s |' % (r, ' | '.join(cells)))
    print()
print('## 3. 굶는 마을의 값 차례(먹을 것 · 열량 1 당 값 높은 차례 · 넷 평균) — ㉮ · ㉯ 가 뒤집나\n')
for var, n in VARS:
    L = defaultdict(list)
    for r in PHI:
        for x in out.get((var, r), []):
            if x[0] in STARVE: L[r].append(x[2] / PHI[r])
    order = sorted(L, key=lambda r: -gm(L[r]))
    print('- %s: %s' % (n, ' > '.join('%s %.3g' % (r, gm(L[r])) for r in order)))
print('\n## 4. 굶음과 값 — 식량 값 ÷ 배부른 넷 식량 값 (굶는 쪽 · 오르는가)\n')
for var, n in VARS:
    s = gm([x[2] for x in out.get((var, 'food'), []) if x[0] in STARVE]); f = gm([x[2] for x in out.get((var, 'food'), []) if x[0] in FULL])
    print('- %s: 굶는 %.3g ÷ 배부른 %.3g = %.2f' % (n, s, f, s / f if f else float('nan')))

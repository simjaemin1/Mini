#!/usr/bin/env python3
# (계측 · 제품 0) T1680 할 일 1 — 전쟁 600일: 진 편 몸 수 구간별 끔 ↔ 권고. 원자료 = 판/runs/W_*/ *.t1622.json(싸움 줄) + *.t1404.json(warEcon.log 의 `N틱`)
import json, glob, os, re, statistics as st
D = os.path.dirname(os.path.abspath(__file__)); RUNS = os.path.join(D, '..', 'T1622_2026-12-04', '판', 'runs')
SEEDS = [1020, 7, 42]; ARMS = [('off', '끔'), ('rec', '권고')]
BK = [('작음 1~10', 1, 10), ('중간 11~30', 11, 30), ('큼 31~44', 31, 44), ('아주 큼 45+', 45, 9999)]
pat = re.compile(r'^D(\d+) 전투 (\S+) vs (\S+?)\[.*?(\d+)틱')
def fights(sd, a):
    t = f'W_{a}_{sd}'; h = json.load(open(glob.glob(os.path.join(RUNS, t, '*.t1622.json'))[0], encoding='utf-8')); j = json.load(open(glob.glob(os.path.join(RUNS, t, '*.t1404.json'))[0], encoding='utf-8'))
    tk = {}
    for x in j['warEcon']['log']:
        m = pat.match(x)
        if m: tk[(int(m.group(1)), m.group(2), m.group(3))] = int(m.group(4))
    out = []
    for f in h['fights']:
        s = f['loserSide']
        if not s: continue
        n = f['start'][s]; out.append(dict(n=n, dead=f['dead'][s], fled=f['fledN'], rout=f['rout'].get(s, 0), ticks=tk.get((f['day'], f['atk'], f['def'])), why=f['why']))
    return out
def cell(F):
    n = sum(f['n'] for f in F)
    if not n: return f'{len(F)} 싸움 · 몸 0'
    tk = [f['ticks'] for f in F if f['ticks'] is not None]
    return f"{len(F)} · {sum(f['n'] for f in F)}명 · 죽음 {100*sum(f['dead'] for f in F)/n:.0f} % · 달아남 {100*sum(f['fled'] for f in F)/n:.0f} % · 쫓겨 죽음 원자료에 없음 · 길이 {int(st.median(tk)) if tk else '원자료에 없음'}틱"
L = ['### 진 편 몸 수 구간별(싸움 수 · 진 편 시작 몸 수 합 · 죽음 몫 · 살아 달아난 몫 · 쫓겨 죽은 몫 · 싸움 길이 가운데)', '', '칸 = `싸움 수 · 진 편 시작 몸 · 죽음 % · 달아남 % · 쫓겨 죽음 · 길이(틱 가운데)`. 죽음 + 달아남 = 100 % (정산 때 살아 있던 몸이 달아난 몸).', '', '| 구간 | 시드 | 끔 | 권고 |', '|---|---|---|---|']
ALL = {}
for sd in SEEDS:
    for a, _ in ARMS: ALL[(sd, a)] = fights(sd, a)
for name, lo, hi in BK:
    for sd in SEEDS:
        L.append(f"| {name} | {sd} | " + ' | '.join(cell([f for f in ALL[(sd, a)] if lo <= f['n'] <= hi]) for a, _ in ARMS) + ' |')
L += ['', '### 시드 합(구간 없이)', '', '| 시드 | 끔 | 권고 |', '|---|---|---|']
for sd in SEEDS: L.append(f'| {sd} | ' + ' | '.join(cell([f for f in ALL[(sd, a)] if f['n'] > 0]) for a, _ in ARMS) + ' |')
L += ['', '### 구간 합(세 시드 · 구간 끼리 시드 영향을 지우고 봄)', '', '| 구간 | 끔 | 권고 |', '|---|---|---|']
for name, lo, hi in BK: L.append(f'| {name} | ' + ' | '.join(cell([f for sd in SEEDS for f in ALL[(sd, a)] if lo <= f['n'] <= hi]) for a, _ in ARMS) + ' |')
# 크기 맞춰 본 시드 42 vs 나머지: 끔/권고 죽음 몫 (큰 구간 31+ · 작은 구간 ≤30)
def share(F): n = sum(f['n'] for f in F); return (100 * sum(f['dead'] for f in F) / n) if n else None
L += ['', '### 큰 싸움(31+) · 작은 싸움(≤30) 두 덩이 — 진 편 죽음 몫(끔 → 권고 · 몸 수 합)', '', '| 시드 | 작은(≤30) | 큰(31+) |', '|---|---|---|']
def two(F, lo, hi):
    G = [f for f in F if lo <= f['n'] <= hi]; return share(G), sum(f['n'] for f in G)
fmt = lambda x: '—' if x is None else f'{x:.0f}'
for sd in SEEDS + ['세 시드']:
    Fo = [f for s in (SEEDS if sd == '세 시드' else [sd]) for f in ALL[(s, 'off')]]; Fr = [f for s in (SEEDS if sd == '세 시드' else [sd]) for f in ALL[(s, 'rec')]]
    (a, an), (b, bn) = two(Fo, 1, 30), two(Fr, 1, 30); (c, cn), (d, dn) = two(Fo, 31, 9999), two(Fr, 31, 9999)
    L.append(f'| {sd} | {fmt(a)} → {fmt(b)} % ({an} → {bn}명) | {fmt(c)} → {fmt(d)} % ({cn} → {dn}명) |')
open(os.path.join(D, '전쟁_크기별.md'), 'w', encoding='utf-8').write('\n'.join(L) + '\n'); print('\n'.join(L))
# --- 덧붙임: 45+ 싸움 낱낱 · 시드 42 권고에서 아주 큰 둘을 빼면
extra = ['', '### 45+ 싸움 낱낱(진 편 시작 · 죽음 · 달아남 · 궤주 중 · 끝 이유 · 틱)', '']
for sd in SEEDS:
    for a, an in ARMS:
        for f in ALL[(sd, a)]:
            if f['n'] >= 45: extra.append(f"* 시드 {sd} {an}: 시작 {f['n']} · 죽음 {f['dead']} · 달아남 {f['fled']} · 궤주 {f['rout']} · {f['why']} · {f['ticks']}")
F42 = [f for f in ALL[(42, 'rec')] if f['n'] < 45]; F42o = ALL[(42, 'off')]
extra.append(''); extra.append(f"시드 42 권고에서 45+ 둘을 빼면: 진 편 죽음 {share(F42):.0f} % (싸움 {len(F42)} · 몸 {sum(f['n'] for f in F42)}) · 끔 {share(F42o):.0f} % — 빼면 −{share(F42o)-share(F42):.0f} 점(시드 1020 −24 · 7 −18 점 · 아래 표와 견줌)")
for sd in SEEDS:
    o, r = [f for f in ALL[(sd, 'off')] if f['n'] < 45], [f for f in ALL[(sd, 'rec')] if f['n'] < 45]
    extra.append(f"* 45 미만만(시드 {sd}): {share(o):.0f} → {share(r):.0f} %  (Δ {share(r)-share(o):+.0f} 점 · 싸움 {len(o)} → {len(r)})")
open(os.path.join(D, '전쟁_크기별.md'), 'a', encoding='utf-8').write('\n'.join(extra) + '\n'); print('\n'.join(extra))

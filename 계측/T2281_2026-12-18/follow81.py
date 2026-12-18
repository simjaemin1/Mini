# T2281 ③ — 한 판(갈래 · 시드)에서 날 365 대비 가장 깊이 꺼진 마을 하나를 날마다 따라감 · argv: 뿌리 갈래 시드 [마을]
# 줄: 날 · 사람 · 식량등가 · 그날 싸움(침/막음 · 상대 · 승패 · 죽음) · 싸움 죽음 · 끌려감 · 굶어 · 늙어 · 떠남 · 들어옴(= ΔN + Δ모든죽음 + Δ싸움 + Δ떠남 + Δ끌려감 — 태어남 · 옮겨 옴 · 끌려 옴 합)
import json, sys, glob, os, importlib.util
H = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location('tab', os.path.join(H, '..', 'T2143_2026-12-12', 'tab.py')); T = importlib.util.module_from_spec(spec); spec.loader.exec_module(T)
ROOT, A, S = sys.argv[1:4]
D = {}
for f in sorted(glob.glob('%s/a%s-%s-day.b*.json' % (ROOT, A, S))): D.update({int(k): v for k, v in json.load(open(f))['D'].items()})
ds = sorted(d for d in D if d >= 365)
V = sys.argv[4] if len(sys.argv) > 4 else max(D[ds[0]], key=lambda v: D[ds[0]][v][0] - min(D[d][v][0] for d in ds if v in D[d]))
ev = T.load('%s/a%s-%s-obs' % (ROOT, A, S)); R = T.table(A, ev, 365, 730)
F = {}
for r in R:
    if V in (r['atk'], r['df']): F.setdefault(r['day'], []).append(('침→' + r['df'] if r['atk'] == V else '막음←' + r['atk']) + (' 이김' if (r['win'] == (r['atk'] == V)) else ' 짐') + ' 죽음 %d·%d 몸 %s·%s' % (r['atkCas'], r['defCas'], r['atkStart'], r['defStart']))
LT = {}
for e in ev:
    if e['k'] == 'log' and '노획을 짐에' in e['m']:
        for r in R:
            if r['win'] and r['df'] == V and abs(r['day'] - e['day']) <= 1 and e['m'].startswith(r['atk']): LT[e['day']] = e['m']
print('마을', V, '갈래', A, '시드', S)
prev = None; sumIn = 0
for d in ds:
    x = D[d].get(V)
    if not x: continue
    N, fe, fd, nat, war, dead, emig, cap = x
    if prev:
        dN = N - prev[0]; inn = dN + (dead - prev[5]) + (war - prev[4]) + (emig - prev[6]) + (cap - prev[7])
        if d > 365: sumIn += inn
        ch = (dN != 0 or d in F or d in LT or war != prev[4] or cap != prev[7])
        if ch: print(d, 'N', N, 'fe', fe, '|', '; '.join(F.get(d, [])), '| 싸움죽음 +%d 끌려감 +%d 굶어 +%d 늙어 +%d 떠남 +%d 들어옴 %+d' % (war - prev[4], cap - prev[7], fd - prev[2], nat - prev[3], emig - prev[6], inn), '| ' + LT[d] if d in LT else '')
    prev = x
print('날 %d → %d : %d → %d · 들어옴 합 %d' % (ds[0], ds[-1], D[ds[0]][V][0], D[ds[-1]][V][0], sumIn))

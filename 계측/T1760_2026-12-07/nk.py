# T1760 — 세계 N ÷ K(마을 가운데 · 사람 합 ÷ K 합) 날 고름 + (선택) 세계 날 줄(사람 · K 합 · 로지스틱 · 세 항 · 출생)
#   python3 nk.py <이름>=<obs.json> … [--lines <이름>]
import json, sys, statistics as st, collections as C
args = [a for a in sys.argv[1:] if not a.startswith('--')]; LN = sys.argv[sys.argv.index('--lines') + 1] if '--lines' in sys.argv else None
out = ['| 판 | N ÷ K 마을 가운데(날 · 값) | 사람 합 ÷ K 합 |', '|---|---|---|']
for a in args:
    if '=' not in a: continue
    name, f = a.split('=', 1); J = json.load(open(f)); c = {x: i for i, x in enumerate(J['cols'])}
    by = C.defaultdict(list)
    for r in J['rows']: by[r[c['d']]].append(r)
    ds = sorted(by); pick = [d for d in (ds[0], 365, 730, ds[-1]) if d in by]
    pick = sorted(set(pick))
    m = lambda d: st.median(r[c['N0']] / r[c['K']] for r in by[d] if r[c['N0']] > 0 and r[c['K']])
    w = lambda d: sum(r[c['N0']] for r in by[d]) / max(1e-9, sum(r[c['K']] for r in by[d] if r[c['N0']] > 0))
    out.append(f"| {name} | {' · '.join(f'{d}: {m(d):.2f}' for d in pick)} | {' · '.join(f'{d}: {w(d):.2f}' for d in pick)} |")
    if name == LN:
        L = ['', f'### {name} — 세계 날 줄(30날마다 · 항은 그날 마을 합 · 사람 단위)', '', '| 날 | 사람 | K 합 | N ÷ K 가운데 | 로지스틱 | 건강 | 행복 | 위신 | 출생(30날) | 굶는 마을 |', '|---|---|---|---|---|---|---|---|---|---|']
        acc = 0
        for d in ds:
            acc += sum(r[c['born']] or 0 for r in by[d])
            if d % 30 and d not in (1, ds[-1]): continue
            R = by[d]; s = lambda k: sum((r[c[k]] or 0) for r in R)
            L.append(f"| {d} | {sum(r[c['N0']] for r in R):,} | {sum(r[c['K']] for r in R if r[c['N0']] > 0):,.0f} | {m(d):.2f} | {s('logi'):.1f} | {s('health'):.1f} | {s('happy'):.1f} | {s('prest'):.1f} | {acc} | {sum(1 for r in R if (r[c['starveN']] or 0) > 0)} |"); acc = 0
        out += L
print('\n'.join(out))

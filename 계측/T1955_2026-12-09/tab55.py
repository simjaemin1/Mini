# T1955 덧 표: python3 tab55.py [K12 obs 폴더] — 열흘마다 사냥꾼 · 빈손 사냥꾼-날 · 고기 0 여섯 마을 사냥꾼 · 사람 · 굶어 죽음
import json, sys
O = sys.argv[1] if len(sys.argv) > 1 else '/home/user/t1936/K12/obs'
SIX = ['광산2', '광산3', '광산4', '임업1', '임업2', '임업3']
T = {o['d']: {r['n']: r for r in o['rows']} for o in (json.loads(l) for l in open(f'{O}/t1924.jsonl')) if 'rows' in o}
g = lambda r, k: (r.get(k) or 0)
ds = sorted(T); print('| 날 | 사냥꾼 | 열흘 몸 사냥꾼-날 · 빈손 | 빈손 % | 여섯 마을 사냥꾼 | 사람 | 굶어 죽음 누계(기간) |')
print('|---|---|---|---|---|---|---|')
fd0 = sum(g(r, 'fd') for r in T[ds[0]].values())
for d in [x for x in ds if x % 10 == 0 or x == ds[-1] or x == ds[0]]:
    w = [x for x in ds if d - 10 < x <= d]
    hb = sum(g(r, 'hb') for x in w for r in T[x].values()); he = sum(g(r, 'hEmpty') for x in w for r in T[x].values())
    print(f"| {d} | {sum(g(r,'h') for r in T[d].values())} | {hb} · {he} | {round(100*he/max(1,hb),1)} | {' · '.join(str(g(T[d].get(v,{}),'h')) for v in SIX)} | {sum(g(r,'pop') for r in T[d].values())} | {sum(g(r,'fd') for r in T[d].values())-fd0} |")

# T1969 덧 표: python3 tab69add.py [K12 obs 폴더] — 날 1,200 에 사냥꾼이 둘 넘는 마을: 200날(1,001 ~ 1,200) 잡은 고기 · 사냥꾼 수(새 판 0 · 있는 줄만)
import json, sys
O = sys.argv[1] if len(sys.argv) > 1 else '/home/user/t1936/K12/obs'
T = {o['d']: {r['n']: r for r in o['rows']} for o in (json.loads(l) for l in open(f'{O}/t1924.jsonl')) if 'rows' in o}
g = lambda r, k: (r.get(k) or 0)
ds = sorted(T); a, z = ds[0], ds[-1]
print(f'날 {a} ~ {z} ({len(ds)}날)\n')
print('| 마을 | 사냥꾼 날 1,001 → 1,100 → 1,200 | 200날 몸 사냥꾼-날 | 빈손 | 잡은 날(hGot) | 잡은 고기(got) 합 | 들어온 고기(meatIn) 합 | 땅 game | 사람 날 1,200 |')
print('|---|---|---|---|---|---|---|---|---|')
for n, r in sorted(T[z].items(), key=lambda x: -g(x[1], 'h')):
    if g(r, 'h') <= 1: continue
    S = lambda k: sum(g(T[d].get(n, {}), k) for d in ds)
    mid = T.get(1100, {}).get(n, {})
    print(f"| {n} | {g(T[a].get(n,{}),'h')} → {g(mid,'h')} → {g(r,'h')} | {S('hb')} | {S('hEmpty')} | {S('hGot')} | {round(S('got'),1)} | {round(S('meatIn'),1)} | {r.get('game')} | {g(r,'pop')} |")

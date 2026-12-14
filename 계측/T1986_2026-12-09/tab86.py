# T1986 표: python3 tab86.py [K12] [KW] [KR] [KD obs] — 끔(K12 · 있는 줄) ↔ window ↔ real · 날 1,101 ~ 1,200(t1924 줄)
import json, sys
O = sys.argv[1:] or ['/home/user/t1936/K12/obs', '/home/user/t1936/KW/obs', '/home/user/t1936/KR/obs', '/home/user/t1936/KD/obs']
NAMES = ['끔', 'window', 'real', 'food']
def load(o, skip):
    L = open(f'{o}/t1924.jsonl').read().splitlines()[skip:]
    T = {}
    for l in L:
        x = json.loads(l)
        if 'rows' in x and 1101 <= x['d'] <= 1200: T[x['d']] = {r['n']: r for r in x['rows']}
    return T
Ts = [load(O[0], 0)] + [load(o, 200) for o in O[1:] if __import__('os').path.exists(f'{o}/t1924.jsonl')]
Ts = [T for T in Ts if T]
g = lambda r, k: (r.get(k) or 0) if r else 0
def gotN(T, n=None):   # `_t1195Got` 는 판(마디) 안 누계 — 마디가 바뀌면 0 에서 다시. 날마다 늘어난 만큼(줄면 새 마디 = 그날 값)을 더한다
    tot = 0; prev = 0
    for d in sorted(T):
        x = sum(g(r, 'got') for r in T[d].values()) if n is None else g(T[d].get(n), 'got')
        tot += (x - prev) if x >= prev else x; prev = x
    return tot
print('## 판 셋 합(날 1,101 ~ 끝)\n')
print('| 팔 | 끝 날 | 세계 사냥꾼 1,101 → 끝 | 몸 사냥꾼-날 · 빈손 | 잡은 마리 합 | 사람 끝 | 굶어 죽음(기간) | 빈 마을 | 사냥을 새로 시작한 마을 |')
print('|---|---|---|---|---|---|---|---|---|')
for nm, T in zip(NAMES, Ts):
    ds = sorted(T); a, z = ds[0], ds[-1]
    hb = sum(g(r, 'hb') for d in ds for r in T[d].values()); he = sum(g(r, 'hEmpty') for d in ds for r in T[d].values())
    got = gotN(T)
    start = sorted({n for d in ds for n, r in T[d].items() if g(r, 'h') > 0 and g(T[a].get(n), 'h') == 0})
    print(f"| {nm} | {z} | {sum(g(r,'h') for r in T[a].values())} → {sum(g(r,'h') for r in T[z].values())} | {hb} · {he} ({round(100*he/max(1,hb),1)} %) | {got} | {sum(g(r,'pop') for r in T[z].values())} | {sum(g(r,'fd') for r in T[z].values()) - sum(g(r,'fd') for r in T[a].values())} | {sum(1 for r in T[z].values() if g(r,'pop') == 0)} | {len(start)} {' · '.join(start)} |")
print('\n## 세 마을 사냥꾼(열흘마다)\n')
V = ['임업1', '어촌11', '광산2']
print('| 날 | ' + ' | '.join(f'{v} {nm}' for v in V for nm in NAMES[:len(Ts)]) + ' |')
print('|---' * (1 + len(V) * len(Ts)) + '|')
for d in range(1101, 1201):
    if d % 10 and d != 1101: continue
    print(f'| {d} | ' + ' | '.join(str(g(T.get(d, {}).get(v), 'h')) if d in T else '' for v in V for T in Ts) + ' |')
print('\n## 실제로 짐승이 드는 마을(기간 든 마리 > 0 · 어느 팔이든) — 팔별 사냥꾼(끝 날) 끔보다 줄었나\n')
base = Ts[0]; zb = max(base)
live = sorted({n for T in Ts for n in T[max(T)] if gotN(T, n) > 0})
print('| 마을 | 끔 잡은 마리 · 사냥꾼 끝 | ' + ' | '.join(f'{nm} 잡은 마리 · 사냥꾼 끝' for nm in NAMES[1:len(Ts)]) + ' |')
print('|---' * (1 + len(Ts)) + '|')
rows = []
for n in live:
    cells = []; worse = False
    for T in Ts:
        z = max(T); got = gotN(T, n)
        cells.append((got, g(T[z].get(n), 'h')))
    for c in cells[1:]:
        if c[1] < cells[0][1]: worse = True
    rows.append((not worse, n, cells))
for w, n, cells in sorted(rows):
    print(f"| {'★ ' if not w else ''}{n} | " + ' | '.join(f'{c[0]} · {c[1]}' for c in cells) + ' |')

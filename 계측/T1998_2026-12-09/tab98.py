# T1998 표: python3 -I tab98.py [끔 obs] [food obs] — 날 1,200 → 1,300 · 25날마다(탐침 `homes` · t1924 · 마디 값표)
import json, sys, statistics as SS
O = sys.argv[1:] or ['/home/user/t1936/K18/obs', '/home/user/t1936/KD8/obs']
NAMES = ['끔', 'food']
CUTS = [1200, 1225, 1250, 1275, 1300]
def probe(o):
    P = {}
    for l in open(f'{o}/k.probe.jsonl'):
        try: x = json.loads(l)
        except Exception: continue
        P[x['d']] = x   # 마디를 다시 돈 날은 뒤 줄이 덮는다
    return P
def t24(o):
    T = {}
    for l in open(f'{o}/t1924.jsonl'):
        x = json.loads(l)
        if 'rows' in x: T[x['d']] = {r['n']: r for r in x['rows']}
    return T
def prices(o):
    R = {}
    try:
        for l in open(f'{o}/prices.jsonl'):
            x = json.loads(l); R[x['d']] = SS.median([v[0] for v in x['v'].values() if v[0] is not None])
    except FileNotFoundError: pass
    return R
g = lambda r, k: (r.get(k) or 0) if r else 0
def gotN(T, a, z, n=None):   # `_t1195Got` = 마디 안 누계 → 날마다 는 만큼(줄면 새 마디)
    tot = 0; prev = None
    for d in sorted(T):
        x = sum(g(r, 'got') for r in T[d].values()) if n is None else g(T[d].get(n), 'got')
        if prev is not None and a < d <= z: tot += (x - prev) if x >= prev else x
        prev = x
    return tot
def herds(p):
    H = p['homes']; live = [h for h in H.values() if h[2] > 0]
    return sum(h[0] for h in H.values()), sum(1 for h in live if h[0] == 0), sum(1 for h in live if h[0] > 0 and h[1] == 0), len(live)
A = [(nm, probe(o), t24(o), prices(o)) for nm, o in zip(NAMES, O)]
print('| 팔 | 날 | 몸 | 빈 무리(몸 0) / 서식 있는 무리 | 암컷 0 무리(몸 있음) | 낳음 · 잡힘 · 다른 죽음(그 25날) | 사냥꾼(그날) | 든 마리(그 25날) · 사냥꾼-날당 | 사람 | 굶어 죽음(그 25날) | 고기 값(상한 전 · 가운데) |')
print('|---|---|---|---|---|---|---|---|---|---|---|')
for nm, P, T, PR in A:
    prev = None
    for d in CUTS:
        if d not in P or d not in T: continue
        p = P[d]; st = p['body']['w']['st']; di = st['died']
        n, emp, nof, live = herds(p)
        h = sum(g(r, 'h') for r in T[d].values()); pop = sum(g(r, 'pop') for r in T[d].values()); fd = sum(g(r, 'fd') for r in T[d].values())
        if prev:
            a = prev[0]; ps = prev[1]
            born = st['born'] - ps['born']; hunt = di['hunt'] - ps['died']['hunt']
            oth = sum(di[k] - ps['died'][k] for k in di if k != 'hunt')
            hd = sum(sum(g(r, 'h') for r in T[x].values()) for x in T if a < x <= d)
            got = gotN(T, a, d); fdd = fd - prev[2]
            mid = f'{born} · {hunt} · {oth}'; gg = f'{got} · {got / max(1, hd):.4f}'; fds = str(fdd)
        else: mid = gg = fds = '—'
        mp = PR.get(d); mp = f'{mp:.1f}' if mp is not None else '—'
        print(f'| {nm} | {d} | {n} | {emp} / {live} | {nof} | {mid} | {h} | {gg} | {pop} | {fds} | {mp} |')
        prev = (d, json.loads(json.dumps(st)), fd)
# 100날 합
print('\n100날 합(1,200 → 끝):')
for nm, P, T, PR in A:
    ds = [d for d in CUTS if d in P and d in T]
    if len(ds) < 2: continue
    a, z = ds[0], ds[-1]; s0 = P[a]['body']['w']['st']; s1 = P[z]['body']['w']['st']
    print(f"- {nm} {a} → {z}: 몸 {P[a]['body']['w']['alive']} → {P[z]['body']['w']['alive']} · 낳음 {s1['born'] - s0['born']} · 잡힘 {s1['died']['hunt'] - s0['died']['hunt']} · 다른 죽음 {sum(s1['died'][k] - s0['died'][k] for k in s1['died'] if k != 'hunt')} · 넘어감 {s1['out'] - s0['out']} · 넘어옴 {s1['in'] - s0['in']} · 옮겨 걸음 {s1['walkers'] - s0['walkers']} · 사냥꾼 {sum(g(r,'h') for r in T[a].values())} → {sum(g(r,'h') for r in T[z].values())} · 든 마리 {gotN(T, a, z)}")
# 무리별 한 줄(몸이 남은 무리 · 날 1,200 또는 끝)
print('\n## 무리별(몸이 있던 무리 · 무리터 = 마을)\n')
print('| 무리터 | ' + ' | '.join(f'{nm} 몸 1,200 → 끝 · 암컷 · 처음 N0 · 서식 칸 | {nm} 사냥꾼 1,200 → 끝 · 든 마리' for nm, *_ in A) + ' |')
print('|---|' + '---|---|' * len(A))
names = {str(i + 1): v[0] for i, v in enumerate(next(iter(A[0][1].values()))['vil'])}
keys = set()
for nm, P, T, PR in A:
    ds = [d for d in CUTS if d in P]
    if not ds: continue
    for k in (ds[0], ds[-1]):
        for hid, h in P[k]['homes'].items():
            if h[0] > 0: keys.add(hid)
for hid in sorted(keys, key=int):
    cells = []
    for nm, P, T, PR in A:
        ds = [d for d in CUTS if d in P and d in T]
        if not ds: cells += ['—', '—']; continue
        a, z = ds[0], ds[-1]; ha, hz = P[a]['homes'].get(hid), P[z]['homes'].get(hid); vn = names[hid]
        cells.append(f'{ha[0]} → {hz[0]} · {hz[1]} · {hz[3]} · {hz[2]}')
        cells.append(f"{g(T[a].get(vn), 'h')} → {g(T[z].get(vn), 'h')} · {gotN(T, a, z, vn)}")
    print(f'| {names[hid]} | ' + ' | '.join(cells) + ' |')

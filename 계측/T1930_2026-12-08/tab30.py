# T1930 표: python3 tab30.py <A 폴더> <B 폴더> [S16 days.jsonl]
import json, sys, collections
A, B = sys.argv[1], sys.argv[2]; S16 = sys.argv[3] if len(sys.argv) > 3 else None
def jl(f):
    out = {}
    for l in open(f):
        o = json.loads(l)
        if 'err' in o: continue
        out[o.get('day', o.get('d'))] = o
    return out
def arm(D):
    o = {}
    o['days'] = {k: v['rows'] for k, v in jl(f'{D}/obs/t1655-k-1020.days.jsonl').items()}
    o['v'] = jl(f'{D}/obs/t1924.jsonl'); o['day'] = jl(f'{D}/obs/t1924.day.jsonl')
    o['t61'] = json.load(open(f'{D}/obs/t1461.json')); o['hits'] = json.load(open(f'{D}/obs/hits.json')); o['deaths'] = json.load(open(f'{D}/obs/deaths.json'))
    return o
X = {'A': arm(A), 'B': arm(B)}
g = lambda r, k: (r.get(k) or 0)
print('| 팔 | 날 | 사람 | 죽음 누계 | 굶어 죽음 누계 | 떠남 누계 | 짐승에 죽음 누계 | 사냥꾼 | 사냥꾼 몸 | 든 마리 누계 | 그날 든 고기 | 짐승 몸(닿는 거리 안 / 밖 · 종) | 하루 벽시계 초 | 하루 CPU 초 |')
print('|---|---|---|---|---|---|---|---|---|---|---|---|---|---|')
for a in 'AB':
    x = X[a]
    for d in (1001, 1015, 1030, 1044):
        R = x['days'].get(d); V = x['v'].get(d); Dd = x['day'].get(d)
        if not R or not V: continue
        vr = V['rows']; sp = Dd['bsp'] if Dd else {}
        spt = ' · '.join(f'{k} {v[0]}/{v[1]}' for k, v in sorted(sp.items()))
        print(f"| {a} | {d} | {sum(r[1] for r in R)} | {sum(r[4] for r in R)} | {sum(r[5] for r in R)} | {sum(r[7] for r in R)} | {sum(r[11] for r in R)} | {sum(g(r,'h') for r in vr)} | {sum(g(r,'hb') for r in vr)} | {sum(g(r,'got') for r in vr)} | {sum(g(r,'meatIn') for r in vr):.1f} | {spt} | {Dd and Dd.get('wallS')} | {Dd and Dd.get('cpuS')} |")
print()
for a in 'AB':
    x = X[a]; ds = sorted(d for d in x['day'] if d > 1001)
    w = [x['day'][d]['wallS'] for d in ds if x['day'][d].get('wallS') is not None]; c = [x['day'][d]['cpuS'] for d in ds if x['day'][d].get('cpuS') is not None]
    t = [r for r in x['t61']['days'] if r['d'] > 1001]
    mt = max((r.get('cpuUsPerTick') or 0) for r in t) if t else None
    pairs = sum(r.get('pairs') or 0 for r in t); near = sum(r.get('near') or 0 for r in t)
    w61 = [r.get('w61') for r in t if r.get('w61')]
    hb = sum(g(r, 'hb') for d in ds for r in x['v'][d]['rows']) if ds else 0
    hg = sum(g(r, 'hGot') for d in ds for r in x['v'][d]['rows']); he = sum(g(r, 'hEmpty') for d in ds for r in x['v'][d]['rows'])
    meat = sum(g(r, 'meatIn') for d in ds for r in x['v'][d]['rows'])
    print(a, '하루 벽시계 평균', round(sum(w) / len(w), 1), '가운데', sorted(w)[len(w)//2], '· CPU 평균', round(sum(c) / len(c), 1), '· 틱당 CPU µs 가장 큰 날', mt,
          '· 물림', x['hits'], '· 몸 죽음', len(x['deaths']['deaths']), collections.Counter(z['job'] for z in x['deaths']['deaths']),
          '· 마을 밖 몸 × 짐승 짝 합', pairs, '· 짐승 곁 몸 합', near, '· 몸 사냥꾼-날', hb, '잡음', hg, '빈손', he, '· 든 고기 합', round(meat, 1), '· w61 마지막', w61[-1] if w61 else None)
# 덧: Ⓐ 사냥꾼 뽑는 줄
x = X['A']; ds = sorted(d for d in x['v'] if d > 1001)
J = collections.Counter(); grow = set(); hvil = set(); prev = {r['n']: r['h'] for r in x['v'][min(x['v'])]['rows']}
for d in ds:
    for r in x['v'][d]['rows']:
        for k, v in (r.get('jin') or {}).items(): J[k] += v
        if r['h'] > 0: hvil.add(r['n'])
        if r['h'] > prev.get(r['n'], 0) and r['meatIn'] == 0: grow.add(r['n'])
        prev[r['n']] = r['h']
EH = sum(r['h'] for d in ds for r in x['v'][d]['rows'] if r['meatIn'] == 0)
H = sum(r['h'] for d in ds for r in x['v'][d]['rows'])
print('덧 Ⓐ: 사냥꾼-날', H, '· 그 마을 그날 든 고기 0 인 사냥꾼-날', EH, round(EH / max(1, H) * 100, 1), '% · 몸 빈손', round(sum(g(r,'hEmpty') for d in ds for r in x['v'][d]['rows']) / max(1, sum(g(r,'hb') for d in ds for r in x['v'][d]['rows'])) * 100, 1), '% · 고기 0 인 날 사냥꾼이 는 마을', len(grow), '/', len(hvil), '· 사냥꾼이 된 길', dict(J))
if S16:
    s = {json.loads(l)['day']: json.loads(l)['rows'] for l in open(S16)}
    for d in (1015, 1030, 1044): print('S16', d, sum(r[1] for r in s[d]), 'Ⓐ', sum(r[1] for r in X['A']['days'][d]))

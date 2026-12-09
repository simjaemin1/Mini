# T1949 표: python3 tab49.py [루트]  — ⓐ K0(T1944 끔 · 다시 씀) · ⓑ′ K1b(켬 · 떠날 값 고침) · ⓒ′ KH(끔 + 센 가짜 일)
import json, sys, os, collections
R = sys.argv[1] if len(sys.argv) > 1 else '/home/user/t1936'
ARMS = [('ⓐ 끔', 'K0', 't1944'), ('ⓑ′ 켬', 'K1b', 't1949'), ('ⓒ′ 끔+센 가짜', 'KH', 't1949')]
SIX = ['광산2', '광산3', '광산4', '임업1', '임업2', '임업3']
def jl(f): return [json.loads(l) for l in open(f)] if os.path.exists(f) else []
g = lambda r, k: (r.get(k) or 0)
out = {}
for nm, A, jo in ARMS:
    O = f'{R}/{A}/obs'
    T = {o['d']: {r['n']: r for r in o['rows']} for o in jl(f'{O}/t1924.jsonl') if 'rows' in o}
    if not T: continue
    J = {o['d']: o for o in jl(f'{O}/{jo}.jsonl') if 'vil' in o}
    DY = {o['d']: o for o in jl(f'{O}/t1924.day.jsonl')}
    S = json.load(open(f'{O}/t1655-k-1020.s1000.json')) if os.path.exists(f'{O}/t1655-k-1020.s1000.json') else {}
    ds = sorted(d for d in T if d >= 1001); dl = ds[-1]
    names = [v[0] for v in J[min(J)]['vil']] if J else []
    x = {'last': dl}
    x['hd'] = sum(g(r, 'h') for d in ds for r in T[d].values())
    hb = sum(g(r, 'hb') for d in ds if d > 1001 for r in T[d].values()); he = sum(g(r, 'hEmpty') for d in ds if d > 1001 for r in T[d].values())
    x['hb'] = hb; x['empty'] = round(100 * he / max(1, hb), 1)
    x['meat'] = round(sum(g(r, 'meatIn') for d in ds for r in T[d].values()), 1)
    x['beasts'] = (DY.get(dl) or {}).get('bodies')
    x['pop0'] = sum(g(r, 'pop') for r in T[ds[0]].values()); x['pop'] = sum(g(r, 'pop') for r in T[dl].values())
    x['dead'] = sum(g(r, 'dead') for r in T[dl].values()) - sum(g(r, 'dead') for r in T[ds[0]].values())
    x['fd'] = sum(g(r, 'fd') for r in T[dl].values()) - sum(g(r, 'fd') for r in T[ds[0]].values())
    x['emptyV'] = sum(1 for r in T[dl].values() if g(r, 'pop') == 0)
    ser = S.get('ser') or {}
    em = {k: (s[-1][7] - s[0][7]) for k, s in ser.items() if s}; bo = {k: (s[-1][8] - s[0][8]) for k, s in ser.items() if s}
    x['war'] = sum(s[-1][9] - s[0][9] for s in ser.values() if s); x['cap'] = sum(s[-1][11] - s[0][11] for s in ser.values() if s)
    x['warV'] = {names[int(k) - 1] if names and int(k) - 1 < len(names) else k: s[-1][9] - s[0][9] for k, s in ser.items() if s and s[-1][9] - s[0][9]}
    x['emig'] = sum(em.values()); x['born'] = sum(bo.values())
    x['emigV'] = {names[int(k) - 1] if names and int(k) - 1 < len(names) else k: v for k, v in em.items() if v}
    w = [DY[d]['wallS'] for d in ds if d in DY and DY[d].get('wallS')]; x['wall'] = round(sum(w) / max(1, len(w)), 1)
    jd = collections.Counter(); hv = collections.Counter()
    for d in sorted(J):
        if d < 1001: continue
        for v in J[d]['vil']:
            for j, n in v[3].items(): jd[j] += n
    for d in ds:
        for n, r in T[d].items(): hv[n] += g(r, 'h')
    x['jobdays'] = dict(jd); x['six'] = {v: hv[v] for v in SIX}; x['hv'] = hv
    x['fake'] = next((J[d].get('fake') for d in J if J[d].get('fake')), None)
    x['popser'] = [sum(g(r, 'pop') for r in T[d].values()) for d in ds][::5]
    x['P'] = {}
    for o in jl(f'{O}/k.probe.jsonl'): x['P'][o['d']] = o.get('homes')
    out[nm] = x
N = list(out)
print('| 칸 | ' + ' | '.join(N) + ' |'); print('|---' * (len(N) + 1) + '|')
for k, lab in (('last', '끝 날'), ('hd', '사냥꾼-날(econ)'), ('hb', '몸 사냥꾼-날'), ('empty', '빈손 %'), ('meat', '든 고기 합'), ('beasts', '짐승 몸(끝 날)'), ('pop0', '사람(날 1,001)'), ('pop', '사람(끝 날)'), ('emig', '떠남(기간)'), ('born', '출생(기간)'), ('war', '싸움 죽음(기간)'), ('cap', '포로로 나감(기간)'), ('dead', '죽음(기간)'), ('fd', '굶어 죽음(기간)'), ('emptyV', '빈 마을'), ('wall', '하루 벽시계 초')):
    print(f'| {lab} | ' + ' | '.join(str(out[n][k]) for n in N) + ' |')
print('| 고기 0 여섯 마을 사냥꾼-날 | ' + ' | '.join(' · '.join(f"{v} {out[n]['six'][v]}" for v in SIX) for n in N) + ' |')
print('\n가짜 일:', {n: out[n]['fake'] for n in N})
print('\n떠남 마을:', {n: out[n]['emigV'] for n in N})
print('\n싸움 죽음 마을:', {n: out[n]['warV'] for n in N})
a = out[N[0]]
keys = sorted(set().union(*[set(out[n]['jobdays']) for n in N]), key=lambda j: -a['jobdays'].get(j, 0))
print('\n## 일 갈래별 몸-날 · 차')
print('| 일 | ' + ' | '.join(N) + ' | ⓑ′ − ⓐ | ⓒ′ − ⓐ |'); print('|---' * (len(N) + 3) + '|')
for j in keys:
    v = [out[n]['jobdays'].get(j, 0) for n in N]
    print(f'| {j} | ' + ' | '.join(map(str, v)) + ' | ' + ' | '.join(str(v[i] - v[0]) for i in range(1, len(v))) + ' |')
print('\n사람 날 줄(5날마다):', {n: out[n]['popser'] for n in N})
# 덧: 무리터별 새끼(탐침 줄 사이 새로 난 몸) · 몸(끝)
if len(N) > 1:
    b = out[N[1]]; ks = sorted(b['P']); hs = b['P'][ks[-1]] or {}
    born = collections.Counter()
    for d in ks:
        for h, r in (b['P'][d] or {}).items(): born[h] += sum(r[6].values())
    print('\n## 덧 — ⓑ′ 무리터(몸 · 암컷 · 처음 몸 · 45날 새끼) 몸 있는 곳')
    for h, r in sorted(hs.items(), key=lambda kv: -kv[1][0]):
        if r[0] or born[h]: print(h, r[0], r[1], r[3], born[h], r[7])

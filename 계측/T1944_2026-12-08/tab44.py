# T1944 표: python3 tab44.py [폴더 루트]  — 팔 K0(ⓐ 끔) · K1(ⓑ 켬) · KF(ⓒ 끔 + 가짜 일) · 날 1,001 ~ 끝
import json, sys, os, collections
R = sys.argv[1] if len(sys.argv) > 1 else '/home/user/t1936'
ARMS = [('ⓐ 끔', 'K0'), ('ⓑ 켬', 'K1'), ('ⓒ 끔+가짜', 'KF')]
def jl(f): return [json.loads(l) for l in open(f)] if os.path.exists(f) else []
g = lambda r, k: (r.get(k) or 0)
out = {}
for nm, A in ARMS:
    O = f'{R}/{A}/obs'
    T = {o['d']: {r['n']: r for r in o['rows']} for o in jl(f'{O}/t1924.jsonl') if 'rows' in o}
    J = {o['d']: o for o in jl(f'{O}/t1944.jsonl') if 'vil' in o}
    DY = {o['d']: o for o in jl(f'{O}/t1924.day.jsonl')}
    if not T: continue
    ds = sorted(d for d in T if d >= 1001); dl = ds[-1]
    x = {'last': dl}
    x['hd'] = sum(g(r, 'h') for d in ds for r in T[d].values())
    hb = sum(g(r, 'hb') for d in ds if d > 1001 for r in T[d].values()); he = sum(g(r, 'hEmpty') for d in ds if d > 1001 for r in T[d].values())
    x['empty'] = round(100 * he / max(1, hb), 1); x['hb'] = hb
    x['meat'] = round(sum(g(r, 'meatIn') for d in ds for r in T[d].values()), 1)
    x['beasts'] = (DY.get(dl) or {}).get('bodies')
    x['pop'] = sum(g(r, 'pop') for r in T[dl].values()); x['pop0'] = sum(g(r, 'pop') for r in T[ds[0]].values())
    x['fd'] = sum(g(r, 'fd') for r in T[dl].values()) - sum(g(r, 'fd') for r in T[ds[0]].values())
    x['dead'] = sum(g(r, 'dead') for r in T[dl].values()) - sum(g(r, 'dead') for r in T[ds[0]].values())
    x['emptyV'] = sum(1 for r in T[dl].values() if g(r, 'pop') == 0)
    w = [DY[d]['wallS'] for d in ds if d in DY and DY[d].get('wallS')]; c = [DY[d]['cpuS'] for d in ds if d in DY and DY[d].get('cpuS')]
    x['wall'] = round(sum(w) / max(1, len(w)), 1); x['cpu'] = round(sum(c) / max(1, len(c)), 1)
    jd = collections.Counter(); jv = {}
    for d in sorted(J):
        if d < 1001: continue
        for v in J[d]['vil']:
            for j, n in v[3].items(): jd[j] += n
            jv.setdefault(v[0], []).append((d, v[1], v[2], v[3].get('hunter', 0)))
    x['jobdays'] = dict(jd); x['jv'] = jv; x['fake'] = next((J[d].get('fake') for d in J if J[d].get('fake')), None)
    x['popser'] = [sum(g(r, 'pop') for r in T[d].values()) for d in ds]
    out[nm] = x
names = list(out)
print('| 칸 | ' + ' | '.join(names) + ' |'); print('|---' * (len(names) + 1) + '|')
for k, lab in (('last', '끝 날'), ('hd', '사냥꾼-날(econ)'), ('hb', '몸 사냥꾼-날'), ('empty', '빈손 %'), ('meat', '든 고기 합'), ('beasts', '짐승 몸(끝 날)'), ('pop0', '사람(날 1,001)'), ('pop', '사람(끝 날)'), ('dead', '죽음(기간)'), ('fd', '굶어 죽음(기간)'), ('emptyV', '빈 마을'), ('wall', '하루 벽시계 초'), ('cpu', '하루 CPU 초')):
    print(f'| {lab} | ' + ' | '.join(str(out[n][k]) for n in names) + ' |')
print('\n가짜 일:', {n: out[n]['fake'] for n in names})
print('\n## 일 갈래별 몸-날(날 1,001 ~ 끝) · ⓑ − ⓐ · ⓒ − ⓐ')
A0 = out.get('ⓐ 끔'); 
if A0:
    keys = sorted(set().union(*[set(out[n]['jobdays']) for n in names]), key=lambda j: -A0['jobdays'].get(j, 0))
    print('| 일 | ' + ' | '.join(names) + ' | ⓑ − ⓐ | ⓒ − ⓐ |'); print('|---' * (len(names) + 3) + '|')
    for j in keys:
        v = [out[n]['jobdays'].get(j, 0) for n in names]
        db = v[1] - v[0] if len(v) > 1 else ''; dc = v[2] - v[0] if len(v) > 2 else ''
        print(f'| {j} | ' + ' | '.join(map(str, v)) + f' | {db} | {dc} |')
    if 'ⓑ 켬' in out:
        B = out['ⓑ 켬']
        dh = []
        for v, s in A0['jv'].items():
            ha = sum(x[3] for x in s); hb_ = sum(x[3] for x in B['jv'].get(v, []))
            dh.append((hb_ - ha, v))
        dh.sort()
        print('\n## 사냥꾼이 가장 준 마을 다섯 — 곳간 날치(×100 → 날) 처음 · 끝 · 가장 낮은')
        print('| 마을 | 사냥꾼-날 ⓐ → ⓑ | 사람 끝 ⓐ → ⓑ | 곳간 날치 ⓐ 처음 · 끝 · 최저 | ⓑ 처음 · 끝 · 최저 |'); print('|---|---|---|---|---|')
        for dd, v in dh[:5]:
            sa, sb = A0['jv'][v], B['jv'].get(v, [])
            f = lambda s: f"{s[0][2]/100:.0f} · {s[-1][2]/100:.0f} · {min(x[2] for x in s)/100:.0f}" if s else '-'
            print(f"| {v} | {sum(x[3] for x in sa)} → {sum(x[3] for x in sb)} | {sa[-1][1]} → {sb[-1][1] if sb else '-'} | {f(sa)} | {f(sb)} |")
print('\n사람 날 줄:', {n: out[n]['popser'][::5] for n in names})

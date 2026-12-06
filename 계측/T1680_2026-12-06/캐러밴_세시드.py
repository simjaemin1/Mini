#!/usr/bin/env python3
# (계측 · 제품 0) T1680 할 일 3 — 캐러밴 세 시드: 길 위 만남 · 싸움 · 도적단 · 닿은 짐 · 빈 마을(끔 → 권고) + 시드 7 월별 갈림
import json, os
D = os.path.dirname(os.path.abspath(__file__)); RUNS = os.path.join(D, '..', 'T1622_2026-12-04', '판', 'runs')
def load(sd, a):
    t = f'B_{a}_{sd}'; p = os.path.join(RUNS, t)
    return json.load(open(os.path.join(p, f'{t}-{sd}.json.t1404.json'), encoding='utf-8')), json.load(open(os.path.join(p, f'{t}-{sd}.json'), encoding='utf-8'))
L = ['| 시드 | 팔 | 길 위 만남 | 혼자 달아남(fled) | 싸움 | 호위 이김(repel) | 짐 잃음(lost) | 도적단 수 | 단이 소굴 둔 마을 수(near) | 약탈 건 | 닿은 짐(식량) | 잃은 짐 | 털린 캐러밴 | 빈 마을 |', '|---|---|---|---|---|---|---|---|---|---|---|---|---|---|']
for sd in (1020, 7, 42):
    for a, an in (('off', '끔'), ('rec', '권고')):
        j, r = load(sd, a); s = j['t1431']['st']; ix = {k: i for i, k in enumerate(j['wcols'])}; w = j['w']
        sm = lambda k: round(sum(x[ix[k]] or 0 for x in w))
        L.append(f"| {sd} | {an} | {s['n']} | {s['fled']} | {s['fight']} | {s['repel']} | {s['lost']} | {len(j['gangs'])} | {len({g['near'] for g in j['gangs']})} | {sm('lootN')} | {sm('foodImp')} | {sm('lost')} | {sm('raided')} | {r['empty']} |")
L += ['', '### 시드 7 닿은 짐 월별 합(90일 · 끔 → 권고) · 살아 있는 사람 수', '', '| 날 구간 | 닿은 짐 끔 | 권고 | Δ | 끝 인구 끔 | 권고 |', '|---|---|---|---|---|---|']
jo, _ = load(7, 'off'); jr, _ = load(7, 'rec'); ix = {k: i for i, k in enumerate(jo['wcols'])}
for lo in range(0, 730, 90):
    hi = min(lo + 90, 730); f = lambda J, k: sum(x[ix[k]] or 0 for x in J['w'][lo:hi])
    a, b = f(jo, 'foodImp'), f(jr, 'foodImp'); L.append(f"| {lo+1}~{hi} | {a:.0f} | {b:.0f} | {b-a:+.0f} | {jo['w'][hi-1][ix['pop']]} | {jr['w'][hi-1][ix['pop']]} |")
open(os.path.join(D, '캐러밴_세시드.md'), 'w', encoding='utf-8').write('\n'.join(L) + '\n'); print('\n'.join(L))

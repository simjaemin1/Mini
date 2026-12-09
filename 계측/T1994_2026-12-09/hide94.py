# T1994 ③ 가죽까지 친 몫(판 0): python3 hide94.py <KD run w.db(날 1,200)> <KD t1969.jsonl>
#   마을마다 그날 값표(`_priceCache` · 날 1,199 · 전환 문과 같이 0.05 ~ 200 으로 자름) · 고기 · 가죽 · 뿔 · 뼈 · 털 기억(`_allocEma`) ÷ 사냥꾼
#   food 몫 = 고기 ÷ h × w(food) · 더한 몫 = food 몫 + Σ 품목 ÷ h × w(품목) · 가장 싼 다른 일 = 그 마을 마지막 전환 문(B 훅)의 사냥꾼 밖 가장 싼 값
import sqlite3, json, sys
c = sqlite3.connect(sys.argv[1]); V = ['임업1', '어촌11', '농촌22', '임업3', '어촌1', '농촌1']
last = {}
for l in open(sys.argv[2]):
    o = json.loads(l)
    for b in o.get('B', []):
        last[o['v']] = (o['d'], min((v[0], k) for k, v in b['byJob'].items() if k != 'hunter'))
W = lambda p, k: max(0.05, min(200, p.get(k) or 1))
K = ['leather', 'horn', 'bone', 'fur']
print('| 마을 | 사냥꾼 | 값 food · meat(상한 전) · leather · horn · bone · fur | 기억 ÷ 사냥꾼: 고기 · 가죽 · 뿔 · 뼈 · 털 | food 몫 | 더한 몫 | 가장 싼 다른 일(날) | 순서 |')
print('|---|---|---|---|---|---|---|---|')
for n, es in c.execute('select name, econ_state from villages'):
    if n not in V: continue
    v = json.loads(es); p = v.get('_priceCache') or {}; e = v.get('_allocEma') or {}
    h = sum(1 for x in v.get('npcs', []) if x.get('currentJob') == 'hunter')
    if h == 0: print(f'| {n} | 0 | — | — | — | — | — | — |'); continue
    per = {k: (e.get(k) or 0) / h for k in ['meat'] + K}
    f = per['meat'] * 1 * W(p, 'food'); add = f + sum(per[k] * W(p, k) for k in K)
    d, (cv, cj) = last.get(n, (None, (None, None)))
    sw = (f < cv) != (add < cv) if cv is not None else None
    print(f"| {'★ ' if sw else ''}{n} | {h} | {W(p,'food'):.3f} · {p.get('meat',0):.1f} · {W(p,'leather'):.2f} · {W(p,'horn'):.2f} · {W(p,'bone'):.3f} · {W(p,'fur'):.2f} | {per['meat']:.5f} · {per['leather']:.6f} · {per['horn']:.6f} · {per['bone']:.6f} · {per['fur']:.7f} | {f:.5f} | {add:.5f} | {cj} {cv} ({d}) | {'바뀜' if sw else '같음'}({'빠짐' if add < cv else '남음'}) |")

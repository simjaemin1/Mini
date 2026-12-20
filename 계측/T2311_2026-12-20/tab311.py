# T2311 표 — scan-{on,off}.json → 표_51마을.md (stdout 에도)
import json, sys, statistics as st
D = sys.argv[1] if len(sys.argv) > 1 else '.'
ARMS = [('off', '끔(`T2311_FOOD_KCAL_PRICE=0` = 지금 main)'), ('on', '켬(T2311 · 먹을 것 전부 열량대로)')]
J = {a: json.load(open(f'{D}/scan-{a}.json')) for a, _ in ARMS}
HAUL = [('fish66', '낚시 붕어 66'), ('fish199', '낚시 붕어 199'), ('fish360', '낚시 붕어 360'), ('berry72', '열매 72'), ('herb12', '약초 12'),
        ('grill199', '구운 붕어 199'), ('meat6', '사냥 고기 6'), ('meatCooked6', '구운 사냥 고기 6'), ('meatSmoked6', '훈제 사냥 고기 6')]
V3 = ['농촌1', '어촌2', '임업1']; FARM = 2.61
def val(h): return None if 'err' in h else (h.get('take') or 0)
f = lambda x: '못 팖' if x is None else f'{x:,}'
L = ['# T2311 — 한 시간 벌이 꾸러미 · 되팔기 고리(날 100 세계 1020 · 51 마을 견적 · `villageTradeQuote` · 마을마다 첫 판)\n',
     '곡식 1 = 하루치 2,450 kcal · 농부 하루 2.61 · 판틀 `계측/T2296_2026-12-18/scan296.js`(팔 now) 그대로 · 켬/끔은 손잡이 하나.\n']
for a, an in ARMS:
    L.append(f'\n## {an}\n')
    L.append('| 꾸러미 | ' + ' | '.join(V3) + ' | 51 가운데 | 낮 | 높 | 못 판 마을 | 가운데 ÷ 농부 하루 |')
    L.append('|' + '---|' * (len(V3) + 6))
    for h, hn in HAUL:
        vs = {r['vil']: val(r['haul'][h]) for r in J[a]['vils']}
        ok = [x for x in vs.values() if x is not None]
        med = st.median(ok) if ok else None
        L.append(f'| {hn} | ' + ' | '.join(f(vs.get(v)) for v in V3) + f' | {f(med)} | {f(min(ok) if ok else None)} | {f(max(ok) if ok else None)} | {len(vs)-len(ok)} | {"" if med is None else round(med/FARM,1)} |')
    L.append('\n| 되팔기 고리(곡식 10 으로 사서 바꿔 되팖) | 늚 마을(> 10) | 가장 큰 곳 | 농촌1 |')
    L.append('|---|---|---|---|')
    for nm in J[a]['vils'][0]['loop']:
        rows = [(r['vil'], r['loop'][nm].get('back')) for r in J[a]['vils']]
        up = [(v, b) for v, b in rows if b is not None and b > 10]
        top = max(up, key=lambda x: x[1]) if up else None
        n1 = dict(rows).get('농촌1')
        L.append(f'| {nm} | {len(up)}/51 | {"" if not top else f"{top[0]} {top[1]}"} | {f(n1)} |')
out = '\n'.join(L) + '\n'; open(f'{D}/표_51마을.md', 'w').write(out); print(out)

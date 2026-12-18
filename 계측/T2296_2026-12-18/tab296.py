# T2296 표 — scan-{now,now75,all,own}.json → 표_51마을.md (stdout 에도 요약)
import json, sys, statistics as st
D = sys.argv[1] if len(sys.argv) > 1 else '/home/user/t96'
ARMS = [('now', '지금(main)'), ('now75', '지금 + 낚은 종 팔기 켬(T2075)'), ('own', '직접 잡고 딴 날것만 규칙'), ('all', '열량 있는 먹을 것 전부 규칙')]
J = {a: json.load(open(f'{D}/scan-{a}.json')) for a, _ in ARMS}
HAUL = [('fish66', '낚시 붕어 66(한 시간 낮)'), ('fish199', '낚시 붕어 199(한 시간 중간)'), ('fish360', '낚시 붕어 360(한 시간 높)'), ('berry72', '열매 72'), ('herb12', '약초 12'),
        ('jam24', '열매 72 → 잼 24'), ('grill66', '붕어 66 → 구운 붕어 66'), ('grill199', '붕어 199 → 구운 붕어 199'), ('meat6', '(참고) 사냥 고기 6 kg'), ('meatCooked6', '(참고) 구운 사냥 고기 6'), ('meatSmoked6', '(참고) 훈제 사냥 고기 6')]
V3 = ['농촌1', '어촌2', '임업1']
FARM = 2.61
def cell(h):
    if 'err' in h: return None
    return h.get('take') or 0
def fmt(x):
    return '못 팖' if x is None else f'{x:,}'
L = []
L.append('# T2296 — 한 시간 벌이 꾸러미를 곡식으로(날 100 세계 1020 · 51 마을 견적 · 같은 서버 함수 `villageTradeQuote` · 마을마다 첫 판 · 상태 안 바꿈)\n')
L.append('곡식 1 = 하루치 2,450 kcal. 농부 하루 2.61(T2172 가운데). 낱개는 받는 쪽 내림. 곳간 몫 상한(곡식 25 %)에서 잘리면 * .\n')
for a, an in ARMS:
    L.append(f'\n## {an}\n')
    L.append('| 꾸러미 | 열량 단위 | ' + ' | '.join(V3) + ' | 51 가운데 | 낮 | 높 | 못 판 마을 | 가운데 ÷ 농부 하루 |')
    L.append('|---|---|' + '---|' * (len(V3) + 5))
    for h, hn in HAUL:
        vs = J[a]['vils']; xs = [cell(v['haul'][h]) for v in vs]; ok = [x for x in xs if x is not None]
        u = vs[0]['haul'][h]['units']
        row = []
        for nm in V3:
            v = next(x for x in vs if x['vil'] == nm); c = v['haul'][h]; x = cell(c)
            row.append(fmt(x) + ('*' if c.get('capped') else ''))
        med = st.median(ok) if ok else None
        L.append(f'| {hn} | {u:.2f} | ' + ' | '.join(row) + f' | {fmt(med)} | {fmt(min(ok) if ok else None)} | {fmt(max(ok) if ok else None)} | {len(xs)-len(ok)} | ' + (f'{med/FARM:.1f}' if med is not None else '—') + ' |')
# 되팔기 고리
L.append('\n## 되팔기 고리 — 곡식 10 으로 마을 대표 품목을 사서 바꾼 뒤 다 되팔면(첫 판 견적)\n')
for a, an in ARMS:
    L.append(f'\n### {an}\n')
    names = list(J[a]['vils'][0]['loop'].keys())
    L.append('| 길 | 곡식 > 10 인 마을 | 가장 큰 곳(되판 곡식) | ' + ' | '.join(V3) + ' |'); L.append('|---|---|---|' + '---|' * len(V3))
    for nm in names:
        vs = J[a]['vils']; win = [(v['vil'], v['loop'][nm].get('back') or 0) for v in vs if (v['loop'][nm].get('back') or 0) > 10]
        top = max(win, key=lambda t: t[1]) if win else None
        r3 = []
        for vn in V3:
            l = next(x for x in vs if x['vil'] == vn)['loop'][nm]; r3.append(f"{l.get('made',0)} 개 → {fmt(l.get('back'))}" if l.get('made') else (l.get('why') or '—'))
        L.append(f'| {nm} | {len(win)}/51 | ' + (f'{top[0]} {top[1]:,}' if top else '—') + ' | ' + ' | '.join(r3) + ' |')
    if a == 'now':
        for nm in names:
            win = sorted([(v['vil'], v['loop'][nm].get('back') or 0) for v in J[a]['vils'] if (v['loop'][nm].get('back') or 0) > 10], key=lambda t: -t[1])
            if win: L.append(f'\n- {nm}: ' + ' · '.join(f'{n} {b:,}' for n, b in win))
open(f'{D}/표_51마을.md', 'w').write('\n'.join(L) + '\n')
print('\n'.join(L))

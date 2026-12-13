#!/usr/bin/env python3
# (T2184) 51 마을 × 돌 · 나무 · 약초 · 광석 한 개 값(게시판 삯 · 거래소 1 · 10) ↔ 한 개 품(플레이어 분 · 마을 일꾼 몸-날) 표. 쓰는 법: tab184.py <quotes.json> <n2-rec.json>
import json, sys, statistics as S
D = json.load(open(sys.argv[1])); N2 = json.load(open(sys.argv[2]))
FD = 2.61                     # 농부 하루 곡식(T2166 · T2178 과 같은 자)
DAYMIN = 24                   # 게임 하루 = 현실 24분 → 플레이어 몸-날 = 분 ÷ 24
ITEMS = ['stone', 'wood', 'herb', 'ore']
ORES = ['ore_copper', 'ore_tin', 'ore_gold', 'ore_silver', 'ore_lead', 'ore_obsidian']
WORKER = {'stone': 'mason', 'wood': 'lumberjack', 'herb': 'forager', 'ore': 'miner'}
# 플레이어 품(n2 봇 · 고름 → 냄 한 바퀴 ÷ 낸 개수 · 도구 만들기 · 걸어 돌아오기 포함) / 도구 뒤 캐기만
PL = {'stone': [5.79 / 2, 8.40 / 3, 6.51 / 2, 12.38 / 1], 'wood': [4.12 / 2, 12.08 / 6]}
PLG = {'stone': [0.84 / 2, 0.56 / 4, 0.18 / 2, 0.29 / 2], 'wood': [0.44 / 6, 0.28 / 7, 1.17 / 9, 0.14 / 5]}
def q(lst, p):
    l = sorted(x for x in lst if x is not None)
    if not l: return None
    return l[min(len(l) - 1, int(p * (len(l) - 1) + 0.5))]
def f(x, d=1):
    return '—' if x is None else (f'{x:,.{d}f}' if abs(x) < 1e5 else f'{x:,.0f}')
rows = []
for r in D['rows']:
    pf = (r['pc'].get('food') or 0)
    out = {'name': r['name'], 'vid': r['vid']}
    for it in ITEMS:
        keys = ORES if it == 'ore' else [it]
        # 광석: 그 마을에서 값이 가장 큰 광석 하나로
        best = None
        for k in keys:
            p = r['pc'].get(k) or 0
            if best is None or p > best[1]: best = (k, p)
        k = best[0]; p = best[1]
        T = (r.get('T') or {}).get(k) or {}
        brow = [b for b in r['board'] if b['item'] == k and b['rewItem'] == 'food' and (b['qty'] - (b['filled'] or 0)) > 0]
        board1 = (brow[0]['rewQty'] / brow[0]['qty']) if brow else (p / pf * 1.2 if pf > 0 else None)
        ex1 = (r['q'].get(k + ':1') or {}).get('take'); ex10 = (r['q'].get(k + ':10') or {}).get('take')
        w = r['counts'].get(WORKER[it], 0) or 0
        if it == 'herb': prod = (r.get('forage') or 0) * 0.15
        elif it == 'ore': prod = r.get('ore') or 0
        else: prod = (r['prod'] or {}).get(it, 0) or 0
        per = (prod / w) if w > 0 and prod > 0 else None     # 한 몸이 하루에 곳간에 넣은 개수
        out[it] = dict(k=k, p=p, pf=pf, board=board1, boardOpen=bool(brow), ex1=ex1, ex10=(ex10 / 10 if ex10 else ex10), w=w, per=per,
                       atCap=bool(T and T.get('base') and T.get('maxAdj') and p >= 0.999 * T['base'] * T['maxAdj']), empty=(r['sto'].get(k) or 0) < 1e-9, adj=T.get('adj'), maxAdj=T.get('maxAdj'))
    rows.append(out)
print('# T2184 표 — 넷 켬 날 100(econ 날', D['day'], ') · 농부 하루 = 곡식', FD, '· 플레이어 몸-날 = 분 ÷ 24\n')
print('## ① 한 개 값(곡식) · 51 마을 분포(가운데 · 10 % · 90 % · 가장 큰 마을)\n')
print('| 물건 | 게시판 삯(열린 줄 · 없으면 식) | 거래소 한 개 | 거래소 열 개(한 개당) | 게시판 ÷ 농부 날 | 값(날 끝 캐시)이 값 줄 상한 | 곳간 0 |')
print('|---|---|---|---|---|---|---|')
for it in ITEMS:
    b = [r[it]['board'] for r in rows]; e1 = [r[it]['ex1'] for r in rows]; e10 = [r[it]['ex10'] for r in rows]
    mx = max(rows, key=lambda r: r[it]['board'] or 0)
    cap = sum(r[it]['atCap'] for r in rows); emp = sum(r[it]['empty'] for r in rows)
    print(f"| {it} | {f(q(b,.5))} · {f(q(b,.1))} · {f(q(b,.9))} · {mx['name']} {f(mx[it]['board'])} | {f(q(e1,.5),0)} · {f(q(e1,.1),0)} · {f(q(e1,.9),0)} | {f(q(e10,.5))} · {f(q(e10,.1))} · {f(q(e10,.9))} | {f(q(b,.5)/FD if q(b,.5) else None)} · 90 % {f(q(b,.9)/FD if q(b,.9) else None)} | {cap}/51 | {emp}/51 |")
print('\n## ② 게시판 ÷ 거래소(같은 마을 · 한 개) 분포\n')
print('| 물건 | 마을 수(둘 다 > 0) | 가운데 | 10 % | 90 % | 게시판이 큰 마을 | 거래소가 큰 마을 | 0.2 ~ 5 안 |')
print('|---|---|---|---|---|---|---|---|')
for it in ITEMS:
    rr = [r[it]['board'] / r[it]['ex1'] for r in rows if r[it]['board'] and r[it]['ex1']]
    if not rr: print(f'| {it} | 0 | — | — | — | — | — | — |'); continue
    print(f"| {it} | {len(rr)} | {f(q(rr,.5),2)} | {f(q(rr,.1),2)} | {f(q(rr,.9),2)} | {sum(x>1 for x in rr)} | {sum(x<1 for x in rr)} | {sum(0.2<=x<=5 for x in rr)} |")
print('\n## ③ 한 개 품\n')
print('| 물건 | 플레이어 한 바퀴(분/개 · 도구 · 걸음 포함) | 플레이어 캐기만(분/개) | 마을 일꾼 한 몸 하루 개수(가운데 · 10 % · 90 %) | 한 개 = 일꾼 몸-날 | 일꾼 있는 마을 |')
print('|---|---|---|---|---|---|')
for it in ITEMS:
    per = [r[it]['per'] for r in rows if r[it]['per']]
    pl = PL.get(it); pg = PLG.get(it)
    print(f"| {it} | {f(S.median(pl),2) + ' (' + ' · '.join(f(x,1) for x in pl) + ')' if pl else '봇 마을에 줄 없음'} | {f(S.median(pg),2) if pg else '—'} | {f(q(per,.5),2)} · {f(q(per,.1),2)} · {f(q(per,.9),2)} | {f(1/q(per,.5),2) if per else '—'} | {len(per)}/51 |")
print('\n## ④ 값 ÷ 품(농부 하루 몇 배) — 51 마을\n')
print('한 개 값(곡식) ÷ (한 개 품(몸-날) × 농부 하루 2.61). 1 이면 그 품을 농사에 썼을 때와 같은 벌이다.\n')
print('| 물건 | 게시판 ÷ 일꾼 품(가운데 · 10 % · 90 % · 가장 큰) | 열 배 넘는 마을 | 거래소 ÷ 일꾼 품(가운데 · 90 %) | 게시판 ÷ 플레이어 한 바퀴(가운데 · 90 %) |')
print('|---|---|---|---|---|')
for it in ITEMS:
    bw = [(r[it]['board'] * r[it]['per'] / FD, r['name']) for r in rows if r[it]['board'] and r[it]['per']]
    ew = [r[it]['ex1'] * r[it]['per'] / FD for r in rows if r[it]['ex1'] and r[it]['per']]
    pl = PL.get(it); pmin = S.median(pl) / DAYMIN if pl else None
    bp = [r[it]['board'] / (pmin * FD) for r in rows if r[it]['board'] and pmin]
    if not bw: print(f'| {it} | — | — | — | — |'); continue
    v = [x for x, _ in bw]; mx = max(bw)
    print(f"| {it} | {f(q(v,.5))} · {f(q(v,.1),2)} · {f(q(v,.9))} · {mx[1]} {f(mx[0])} | {sum(x>10 for x in v)}/{len(v)} | {f(q(ew,.5))} · {f(q(ew,.9))} | {f(q(bp,.5)) if bp else '—'} · {f(q(bp,.9)) if bp else '—'} |")
# 시안 셋 — 네 봇 마을 한 시간 삯
print('\n## ⑤ 값 규칙 시안 셋 — 네 봇 마을이 n2 에서 낸 그 양으로 한 시간 삯(곡식) · 고르지 않음\n')
print('ㄱ 지금 식(실제 받은 삯) / ㄴ 마을 일꾼 하루 몫으로 친 값(한 개 = 농부 하루 ÷ 그 마을 일꾼 한 몸 하루 개수 · 일꾼 0 이면 세계 가운데) / ㄷ 지금 식에 한 개당 농부 열흘치(26.1) 상한\n')
med_per = {it: q([r[it]['per'] for r in rows if r[it]['per']], .5) for it in ITEMS}
byname = {r['name']: r for r in rows}
print('| 마을 | 낸 것 | ㄱ 지금 식 | ㄴ 일꾼 하루 몫 | ㄷ 열흘 상한 | 같은 양 거래소(지금) |')
print('|---|---|---|---|---|---|')
for v, rr in N2['per'].items():
    got = [(x[1], x[2], x[3]) for x in rr['rewards'] if x[3] > 0]
    r = byname[v]; a = sum(g for _, _, g in got)
    b = sum(n * FD / (r[it]['per'] or med_per[it]) for it, n, _ in got)
    c = sum(min(g, n * 10 * FD) for it, n, g in got)
    ex = sum((r[it]['ex10'] or 0) * n for it, n, _ in got)
    print(f"| {v} | {' · '.join(f'{it} {n}' for it, n, _ in got)} | {a} | {f(b)} | {f(c)} | {f(ex,0)} |")
json.dump(rows, open(sys.argv[1].replace('.json', '-tab.json'), 'w'), ensure_ascii=False)

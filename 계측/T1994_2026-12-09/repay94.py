# T1994 덧: python3 repay94.py <live-d70b w.db> — 의뢰마다 갚는 값을 먹을 것으로(갚는 양 × 그 마을 값표 `_priceCache`[갚는 품목] ÷ [food]) · 꼬리(한 달 쓰는 양 < 1) ↔ 같은 품목 꼬리 아님
import sqlite3, json, sys
from statistics import median
c = sqlite3.connect(sys.argv[1]); V = {}
for vid, name, es in c.execute('select id,name,econ_state from villages'): V[vid] = (name, json.loads(es))
rows = []
for vid, item, qty, filled, ri, rq, d in c.execute('select vid,item,qty,filled,rew_item,rew_qty,day from village_requests'):
    nm, e = V[vid]; p = e.get('_priceCache') or {}
    ema = (e.get('_consEMA') or {}).get(item, 0) or 0
    pf = p.get('food') or 1; fe = rq * (p.get(ri) or 0) / pf if ri else 0
    rows.append(dict(v=nm, item=item, qty=qty, rew=f'{ri} {rq:g}', fe=fe, per=fe / qty, tail=ema * 30 < 1, ema=ema, pw=p.get(item), day=d))
items = sorted({r['item'] for r in rows if r['tail']})
print('| 품목 | 꼬리 의뢰 수 · 갚는 값(먹을 것 · 한 개당) 가운데 · 범위 | 꼬리 아닌 같은 품목 의뢰 수 · 한 개당 가운데 · 범위 | 꼬리 마을 그 품목 값(가운데) |')
print('|---|---|---|---|')
for it in items:
    T = [r for r in rows if r['item'] == it and r['tail']]; N = [r for r in rows if r['item'] == it and not r['tail']]
    f = lambda L: f"{len(L)} · {median(r['per'] for r in L):.1f} · {min(r['per'] for r in L):.1f} ~ {max(r['per'] for r in L):.1f}" if L else '0'
    print(f"| {it} | {f(T)} | {f(N)} | {median((r['pw'] or 0) for r in T):.2f} |")
print('\n꼬리 의뢰 건마다(갚는 값 큰 차례):\n')
print('| 마을 | 품목 | 의뢰 양 | 갚음 | 먹을 것으로 | 한 달 쓰는 양 | 건 날 |'); print('|---|---|---|---|---|---|---|')
for r in sorted([r for r in rows if r['tail']], key=lambda r: -r['fe']):
    print(f"| {r['v']} | {r['item']} | {r['qty']:g} | {r['rew']} | {r['fe']:.1f} | {r['ema']*30:.2f} | {r['day']} |")

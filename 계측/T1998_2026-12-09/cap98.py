# 덧 — 가죽 · 털은 누가 쓰나(세계 하루 듦 ↔ 쓰임) · 값이 상한(200) 인 품목 수: python3 -I cap98.py <w.db> <이름>
import sqlite3, json, sys
c = sqlite3.connect('file:' + sys.argv[1] + '?mode=ro', uri=True)
CAP = 200
S = {k: {'alloc': 0, 'cons': 0, 'stor': 0, 'tres': 0} for k in ('hide', 'leather', 'fur')}
capAll, capAny, items, nv = None, set(), set(), 0
lg = 0
for n, es in c.execute('select name, econ_state from villages'):
    try: v = json.loads(es)
    except Exception: continue
    nv += 1
    p = v.get('_priceCache') or {}
    capped = {k for k, x in p.items() if isinstance(x, (int, float)) and x >= CAP}
    items |= set(p); capAny |= capped; capAll = capped if capAll is None else capAll & capped
    for k in S:
        S[k]['alloc'] += (v.get('_allocEma') or {}).get(k, 0) or 0
        S[k]['cons'] += (v.get('_consEMA') or {}).get(k, 0) or 0
        S[k]['stor'] += (v.get('storage') or {}).get(k, 0) or 0
        S[k]['tres'] += (v.get('treasury') or {}).get(k, 0) or 0
    lg += v.get('_leatherGoods') or 0
print(f'## {sys.argv[2]} — 마을 {nv}')
print('| 품목 | 하루 듦(`_allocEma` 합) | 하루 쓰임(`_consEMA` 합) | 곳간 합 | 금고 합 |')
print('|---|---|---|---|---|')
for k, s in S.items(): print(f"| {k} | {s['alloc']:.3f} | {s['cons']:.4f} | {s['stor']:.1f} | {s['tres']:.1f} |")
print(f'\n가죽제품(`_leatherGoods`) 합 {lg:.1f}')
print(f'\n값표 품목 {len(items)} · 상한 {CAP} 이상: 모든 마을 {len(capAll or [])} · 한 마을이라도 {len(capAny)}')
print('모든 마을: ' + ' · '.join(sorted(capAll or [])))
print('한 마을만이라도(나머지): ' + ' · '.join(sorted(capAny - (capAll or set()))))

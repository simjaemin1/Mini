# 마디 ck w.db 에서 마을 값표(`_priceCache` · 자르기 전) 고기 · 가죽 · 털 — python3 -I price98.py <w.db> <날> >> prices.jsonl
import sqlite3, json, sys
c = sqlite3.connect('file:' + sys.argv[1] + '?mode=ro', uri=True)
o = {'d': int(sys.argv[2]), 'v': {}}
for n, es in c.execute('select name, econ_state from villages'):
    try: v = json.loads(es)
    except Exception: continue
    p = v.get('_priceCache') or {}
    o['v'][n] = [p.get('meat'), p.get('leather'), p.get('fur'), p.get('food')]
print(json.dumps(o, ensure_ascii=False))

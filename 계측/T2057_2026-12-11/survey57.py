# (러너 밖 · T2057 덧 · 읽기만) 뜬 세계 w.db 51 마을 — 품목별 값 ÷ 먹을 것 값(가운데 · 최소 · 최대) · 곳간 재고 0 인 마을 수 · 마을이 쓰는 양(_consEMA) · 하루 만든 양(dailyProductionBuf)
import sqlite3, json, sys, statistics as st
db, tag = sys.argv[1], sys.argv[2]
c = sqlite3.connect('file:%s?mode=ro' % db, uri=True)
V = [json.loads(es) for (es,) in c.execute('select econ_state from villages')]
items = sys.argv[3].split(',')
print('| %s | 값÷먹을 것 가운데 | 최소 | 최대 | 곳간 0 인 마을 | 쓰는 양 하루(합) | 만든 양 하루(합) |' % tag); print('|---|---|---|---|---|---|---|')
for k in items:
    xs = []; z = 0; cons = 0; prod = 0
    for e in V:
        pc = e.get('_priceCache') or {}; pf = pc.get('food') or 0
        if pf > 0 and pc.get(k) is not None: xs.append(pc[k] / pf)
        if not ((e.get('storage') or {}).get(k) or 0) > 0: z += 1
        cons += (e.get('_consEMA') or {}).get(k, 0) or 0; prod += (e.get('dailyProductionBuf') or {}).get(k, 0) or 0
    if xs: print('| %s | %.1f | %.2f | %.0f | %d/%d | %.2f | %.2f |' % (k, st.median(xs), min(xs), max(xs), z, len(V), cons, prod))
    else: print('| %s | 값 없음 | | | %d/%d | %.2f | %.2f |' % (k, z, len(V), cons, prod))

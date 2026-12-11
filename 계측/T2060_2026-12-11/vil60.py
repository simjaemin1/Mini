# (러너 밖 · T2060 · 읽기만) 세 마을의 농부 하루 · 곳간 먹을 것 · 값(먹을 것 단위)
# 쓰는 법: python3 vil60.py <w.db> 농촌1,어촌2,임업1 item1,item2,…
import sqlite3, json, sys
c = sqlite3.connect('file:%s?mode=ro' % sys.argv[1], uri=True)
names = sys.argv[2].split(','); items = sys.argv[3].split(',') if len(sys.argv) > 3 else []
FE = {'food': 1, 'wheat': 0.72, 'rice': 0.72, 'barley': 0.72, 'millet': 0.881633}
for vid, name, pop, es in c.execute('select id,name,population,econ_state from villages'):
    if name not in names: continue
    e = json.loads(es); cnt = e.get('counts') or {}; prod = e.get('dailyProductionBuf') or {}; sto = e.get('storage') or {}
    nf = cnt.get('farmer', 0) or 0; fd = sum(prod.get(k, 0) * w for k, w in FE.items()) / nf if nf else None
    pc = e.get('_priceCache') or {}; pr = pc.get('prices') if isinstance(pc, dict) and 'prices' in pc else pc
    pf = (pr or {}).get('food') or 1
    print('%s 인구 %s 농부 %d 농부하루 %.2f 곳간먹을것 %.0f 값: %s' % (name, pop, nf, fd or 0, sto.get('food', 0), ' '.join('%s=%.3g' % (k, ((pr or {}).get(k) or 0) / pf) for k in items)))

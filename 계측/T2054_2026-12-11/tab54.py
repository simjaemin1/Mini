# (러너 밖 · T2054 표 · 읽기만) 뜬 세계 w.db 의 village_requests + econ_state(_priceCache · dailyProductionBuf · counts) → 가죽 줄 표
# 쓰는 법: python3 tab54.py <w.db> [날 이름]
import sqlite3, json, sys, collections, statistics as st
db = sys.argv[1]; tag = sys.argv[2] if len(sys.argv) > 2 else ''
c = sqlite3.connect('file:%s?mode=ro' % db, uri=True)
V = {}
for vid, name, pop, es in c.execute('select id,name,population,econ_state from villages'):
    try: V[vid] = (name, pop, json.loads(es))
    except Exception: pass
NEW = ('leather', 'fur', 'bone', 'feather')
req = list(c.execute('select vid,item,qty,filled,rew_item,rew_qty,day from village_requests'))
kind = lambda n: ''.join(ch for ch in n if not ch.isdigit())
print('## %s 의뢰 — 걸린 것 %d 줄 · 새 넷 %d 줄 · 채움 > 0 인 줄 %d' % (tag, len(req), sum(r[1] in NEW for r in req), sum(r[3] > 0 for r in req)))
bykind = collections.defaultdict(collections.Counter)
for r in req:
    if r[1] in NEW: bykind[kind(V[r[0]][0]) if r[0] in V else '?'][r[1]] += 1
print('| 갈래 | ' + ' | '.join(NEW) + ' |'); print('|---|' + '---|' * len(NEW))
for k in sorted(bykind): print('| %s | %s |' % (k, ' | '.join(str(bykind[k][x]) for x in NEW)))
print('\n의뢰 한 줄(새 넷): 마을 · 품목 · 양 · 채움 · 삯 · 건 날 · 삯 ÷ 그 마을 농부 하루 먹을 것')
fd = {}
for vid, (name, pop, e) in V.items():
    cnt = e.get('counts') or {}; prod = e.get('dailyProductionBuf') or {}
    nf = cnt.get('farmer', 0) or 0
    FE = {'food': 1, 'wheat': 0.72, 'rice': 0.72, 'barley': 0.72, 'millet': 0.881633}   # economy-sim.storageFoodPer (채소 · 과일은 채집꾼 몫이라 뺌)
    fd[vid] = (sum(prod.get(k, 0) * w for k, w in FE.items()) / nf) if nf else None   # 농부 하루 = 먹을 것 + 곡식(식량 값) ÷ 농부 수 · 1 먹을 것 = 한 사람 하루치(DAILY_FOOD_CONSUMPTION 1.0)
for r in sorted(req, key=lambda r: (r[1], r[0])):
    if r[1] in NEW:
        f = fd.get(r[0]); print('  %s · %s · %g · %g · %s %g · 날 %d · %s' % (V[r[0]][0] if r[0] in V else r[0], r[1], r[2], r[3], r[4], r[5], r[6], ('%.0f 배' % (r[5] / f)) if f else '-'))
# 값 줄: 마을마다 p(x)/p(food)
print('\n## %s 값(마을 _priceCache · 먹을 것 단위) — 가운데 · 최소 · 최대 · 상한 200 에 닿은 마을' % tag)
keys = ('meat_game', 'meat', 'leather', 'fur', 'bone', 'feather', 'hide')
for k in keys:
    xs = []; cap = 0
    for vid, (name, pop, e) in V.items():
        pc = e.get('_priceCache') or {}; pf = pc.get('food') or 0; px = pc.get(k)
        if pf > 0 and px is not None:
            xs.append(px / pf)
            if px >= 199.999: cap += 1
    if xs: print('  %s: 가운데 %.1f · 최소 %.2f · 최대 %.0f · 마을 %d · 값 200 이상 %d' % (k, st.median(xs), min(xs), max(xs), len(xs), cap))
# 농부 하루
fs = [f for f in fd.values() if f]
print('\n농부 하루(먹을 것 + 곡식 식량 값 ÷ 농부 수 · 사람 하루치): 가운데 %.2f · 최소 %.2f · 최대 %.2f' % (st.median(fs), min(fs), max(fs)))
# 사슴 한 마리(고기 27 · 무두질 가죽 2 · 뿔 1 — animals.dropsOf('deer')) — 가운데 값으로
def med(k):
    xs = []
    for vid, (name, pop, e) in V.items():
        pc = e.get('_priceCache') or {}; pf = pc.get('food') or 0
        if pf > 0 and pc.get(k) is not None: xs.append(pc[k] / pf)
    return st.median(xs) if xs else 0
F = st.median(fs)
for lab, bag in (('고기만', {'meat_game': 27}), ('가죽만', {'leather': 2}), ('고기 + 가죽', {'meat_game': 27, 'leather': 2})):
    val = sum(q * med(k) for k, q in bag.items())
    print('  사슴 %s: 값 %.0f 먹을 것 = 농부 하루 %.0f 배' % (lab, val, val / F))

# T1986 덧: python3 latch86.py <w.db> — 게시판에 열린 의뢰마다 그 마을 · 품목의 쓴 기억(`_consEMA` · 30날 창) · 곳간 · 부족 문(곳간 < 기억 × 5) · 의뢰 양
#   "꼬리뿐" 자 = 한 달 쓰는 양(기억 × 30)이 1 단위 밑(한 달에 한 개도 안 씀) — 내 자(새 수 아님 · 표 읽기용)
import sqlite3, json, sys
c = sqlite3.connect(sys.argv[1])
V = {}
for vid, name, es in c.execute('select id,name,econ_state from villages'):
    try: V[vid] = (name, json.loads(es))
    except Exception: V[vid] = (name, {})
day = c.execute('select max(day) from villages').fetchone()[0]
rows = []
for vid, item, qty, filled, ri, rq, d in c.execute('select vid,item,qty,filled,rew_item,rew_qty,day from village_requests order by vid,item'):
    nm, e = V.get(vid, ('?', {}))
    ema = (e.get('_consEMA') or {}).get(item, 0) or 0
    st = (e.get('storage') or {}).get(item, 0) or 0
    today = (e.get('_consDay') or {}).get(item, 0) or 0
    rows.append((nm, item, round(ema, 4), round(ema * 30, 2), round(st, 2), st < ema * 5, round(today, 3), qty, filled, d, ri, rq))
tail = [r for r in rows if r[3] < 1]
print(f'세계 날 {day} · 열린 의뢰 {len(rows)} · 꼬리뿐(한 달 쓰는 양 < 1) {len(tail)} · 그 가운데 곳간 0 {sum(1 for r in tail if r[4] == 0)}\n')
print('| 마을 | 품목 | 쓴 기억(하루) | 한 달 쓰는 양 | 곳간 | 부족 문 | 오늘 쓴 양 | 의뢰 양 · 채움 | 건 날 | 갚음 |')
print('|---|---|---|---|---|---|---|---|---|---|')
for r in sorted(rows, key=lambda r: r[3]):
    print(f"| {'★ ' if r[3] < 1 else ''}{r[0]} | {r[1]} | {r[2]} | {r[3]} | {r[4]} | {'○' if r[5] else '×'} | {r[6]} | {r[7]} · {r[8]} | {r[9]} | {r[10]} {r[11]} |")
from collections import Counter
print('\n품목별(꼬리뿐):', dict(Counter(r[1] for r in tail)))

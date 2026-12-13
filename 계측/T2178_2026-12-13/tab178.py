# (러너 밖 · T2178 표 ㉮ · 읽기만) 날 100 db 열린 게시판 부탁 전수 — 품목별 줄 · 삯 ÷ 양 · 한 줄 삯 = 농부 몇 날 · 빈손 손님이 채울 수 있나
# 쓰는 법: python3 계측/T2178_2026-12-13/tab178.py <db> [농부 하루 = 2.61]
import sqlite3, sys, json, collections, statistics
db = sqlite3.connect(sys.argv[1]); FD = float(sys.argv[2]) if len(sys.argv) > 2 else 2.61
# 빈손 손님 길(zone.js T1065_NEED · stone-uses CRUDE_TOOLS · forage.js): 맨손 = 자연물 전리품(덤불 열매 · 풀 · 잔가지 · 약초)과 땅 줍기(잔가지 · 자갈 · 풀)
#   제 손 도구 = 돌괭이(자갈 3 · 잔가지 1 · 풀 2 → 돌 · 원석) · 돌도끼(자갈 2 · 잔가지 1 · 풀 2 → 통나무) · 막대 낚싯대(잔가지 · 풀 → 물고기)
HOW = {'herb': '맨손', 'berry': '맨손', 'fiber': '맨손', 'twig': '맨손', 'pebble': '맨손',
       'stone': '돌괭이', 'wood': '돌도끼', 'fish': '낚싯대',
       'ore_copper': '돌괭이(광맥)', 'ore_tin': '돌괭이(광맥)', 'ore_gold': '돌괭이(광맥)', 'ore_silver': '돌괭이(광맥)', 'ore_lead': '돌괭이(광맥)', 'ore_obsidian': '돌괭이(광맥)'}
names = {r[0]: r[1] for r in db.execute('select id,name from villages')}
rows = db.execute('select vid,item,qty,filled,rew_item,rew_qty from village_requests').fetchall()
per = collections.defaultdict(list); vil = collections.defaultdict(lambda: {'food_fill': 0, 'food_any': 0, 'rows': 0})
for vid, item, qty, filled, ri, rq in rows:
    left = qty - filled
    if left <= 0: continue
    how = HOW.get(item, '더 있어야 함')
    per[item].append((left, ri, rq, how, vid))
    v = vil[vid]; v['rows'] += 1
    if ri == 'food': v['food_any'] += 1
    if ri == 'food' and how in ('맨손', '돌괭이', '돌도끼', '낚싯대'): v['food_fill'] += 1
print(f'| 가져올 것 | 줄 | 빈손 길 | 곡식 삯 줄 | 남은 양 가운데 | 삯 가운데 | 삯 ÷ 양 가운데 | 한 줄 삯 = 농부 날(가운데 · 가장 큼) |')
print('|---|---|---|---|---|---|---|---|')
for item, L in sorted(per.items(), key=lambda x: -len(x[1])):
    fl = [x for x in L if x[1] == 'food']
    rq = [x[2] for x in L]; ratio = [x[2] / x[0] for x in L]
    fd = [x[2] / FD for x in fl]
    print(f"| {item} | {len(L)} | {L[0][3]} | {len(fl)} | {statistics.median([x[0] for x in L]):g} | {statistics.median(rq):g} | {statistics.median(ratio):.1f} | {(f'{statistics.median(fd):.1f} · {max(fd):.0f}' if fd else '-')} |")
n51 = len(names); fill = sum(1 for v in vil.values() if v['food_fill'] > 0)
fill_bare = sum(1 for vid, v in vil.items() if any(x[1] == 'food' and x[3] == '맨손' and x[4] == vid for L in per.values() for x in L))
print(f'\n빈손 손님이 채울 수 있는 곡식 삯 부탁이 있는 마을 {fill}/{n51}(맨손만으로는 {fill_bare}) · 곡식 삯 부탁이 있는 마을 {sum(1 for v in vil.values() if v["food_any"])} · 부탁 0 마을 {n51 - len(vil)}')
print('| 마을 | 열린 줄 | 곡식 삯 | 빈손으로 채울 곡식 삯 |'); print('|---|---|---|---|')
for vid in sorted(names):
    v = vil.get(vid, {'rows': 0, 'food_any': 0, 'food_fill': 0}); print(f"| {names[vid]} | {v['rows']} | {v['food_any']} | {v['food_fill']} |")
print('@@' + json.dumps({'fill': fill, 'bare': fill_bare, 'n': n51}))

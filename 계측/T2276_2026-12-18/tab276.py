# (러너 밖 · T2276) scan276 끔 · 켬 JSON 두 개 → 표(마크다운)
import json, sys, statistics as S
off = json.load(open(sys.argv[1])); on = json.load(open(sys.argv[2]))
def med(a): a=[x for x in a if x is not None]; return (S.median(a), min(a), max(a), len(a)) if a else (None,None,None,0)
O = {v['vil']: v for v in off['vils']}; N = {v['vil']: v for v in on['vils']}
print('## 51 마을 고기 6 kg 견적(곡식 낱개)')
for nm, A in (('끔', O), ('켬', N)):
    t = [v.get('q6') for v in A.values()]
    ok = [x for x in t if x]
    m = med(ok)
    print(f'- {nm}: 곡식 주는 마을 {len(ok)}/{len(t)} · 가운데 {m[0]} · 낮 {m[1]} · 높 {m[2]}')
    bad = {}
    for v in A.values():
        if not v.get('q6'): k = (v.get('q6err') or '0')[:40]; bad[k] = bad.get(k, 0) + 1
    if bad: print('  - 못 받음:', '; '.join(f'{k} ×{n}' for k, n in bad.items()))
print('\n| 마을 | 곡식 곳간 | 고기 곳간 | 끔 6 kg | 켬 6 kg | 상한(끔) | 곡식10 → 고기 → 곡식 끔 | 켬 |')
print('|---|---|---|---|---|---|---|---|')
for nm in O:
    a, b = O[nm], N[nm]
    print(f"| {nm} | {a.get('food')} | {a.get('meatStock')} | {a.get('q6')} | {b.get('q6')} | {a.get('cap')} | {a.get('buy10')} → {a.get('back')} | {b.get('buy10')} → {b.get('back')} |")
print('\n## 되팔기 고리(곡식 10 으로 고기를 사서 다 되판 견적)')
for nm, A in (('끔', O), ('켬', N)):
    g = [(v['vil'], v.get('back')) for v in A.values() if (v.get('back') or 0) > 10]
    print(f'- {nm}: 곡식이 느는 마을 {len(g)} {g[:8]}')
print('\n## 게시판 고기 부탁 삯(보이는 값 · 끔 = 장부 약속)')
for nm in O:
    for ra, rb in zip(O[nm].get('req') or [], N[nm].get('req') or []):
        if ra['item'] == 'meat_game': print(f"- {nm}: 고기 {ra['qty']}(남 {ra['remain']}) → {ra['rewItem']} 끔 {ra['rewQty']} · 켬 {rb['rewQty']}")
print('\n## 실제 납품(6 kg 이하)')
for nm, A in (('끔', off), ('켬', on)):
    for d in A['deliver']: print(f"- {nm} {d['vil']}: 고기 {d['n']} → {d['rewItem']} 받음 {d['got']}(보이는 {d['view']} · 장부 {d['internal']}) {d['err'] or ''}")
print('\n## 덧 — 먹을 것 칸: 열량 규칙(곡식 환산 1) ÷ 지금 값(끔 · num)')
cols = {}
for v in O.values():
    for k, x in (v.get('num') or {}).items():
        if x: cols.setdefault(k, []).append(1 / x)
print('| 칸 | 마을 수 | 가운데 배 | 낮 | 높 |'); print('|---|---|---|---|---|')
for k in sorted(cols, key=lambda k: S.median(cols[k])):
    a = cols[k]; print(f'| {k} | {len(a)} | {S.median(a):.3g} | {min(a):.3g} | {max(a):.3g} |')

#!/usr/bin/env python3
# (T2197 덧) hook197q 결과 → 바로잡은 거래소 칸 + 값 규칙 한 장 수. 쓰는 법: python3 tab197q.py <quotes.json>
import json, sys, statistics as S
d = json.load(open(sys.argv[1])); R = d['rows']; per = d['per']
KO = {'stone': '돌', 'wood': '통나무', 'herb': '약초', 'fruit': '열매', 'fish': '물고기(econ fish)', 'meat_game': '사냥 고기'}
def q(xs, p): xs = sorted(xs); return xs[min(len(xs) - 1, int(p * len(xs)))]
def tk(r, k, which='q'): v = r[which].get(k) or {}; return v.get('take') or 0
print('## 51 마을 거래소 곡식(바로잡음 = 플레이어 단위 함수 · 옛 = 단위 함수 빠짐) · 가운데 · 10 % · 90 % · 곡식 > 0 마을\n')
print('| 물건 | 한 낱개 = econ 단위 | 1 econ 단위 = 낱개 | 한 개 바로잡음 | 한 개 옛 | 열 개 바로잡음 | 열 개 옛 |')
print('|---|---|---|---|---|---|---|')
for it in ['stone', 'wood', 'herb', 'fruit', 'fish', 'meat_game']:
    cell = lambda k, w: (lambda xs: f'{S.median(xs):g} · {q(xs,.1):g} · {q(xs,.9):g} · {sum(1 for x in xs if x>0)}/51')([tk(r, k, w) for r in R])
    p = per[it]
    print(f"| {KO[it]} | {p['unitsPerItem']:g} | {p['itemsPerUnit']:.1f} | {cell(it+':1','q')} | {cell(it+':1','q0')} | {cell(it+':10','q')} | {cell(it+':10','q0')} |")
print('\n## 세 마을 · 한 시간 양(T2060) — 부탁(열린 줄 · 낱개마다 삯) ↔ 거래소(바로잡음 · 곳간 곡식 25 % 몫 상한)\n')
print('| 마을 · 곳간 곡식 | 열린 부탁(낱개마다 곡식) | ' + ' | '.join(f"{KO[it]} {d['rows'][0]['hour'][it]['n'] if 'hour' in d['rows'][0] else ''}" for it in []) + '돌 300 | 통나무 540 | 약초 12 | 열매 72 | 물고기 220 | 사냥 고기 6 | 거래소 한 개(돌 · 통나무 · 약초 · 열매 · 물고기 · 고기) |')
print('|---|---|---|---|---|---|---|---|---|')
for r in R:
    if 'hour' not in r: continue
    bd = ', '.join(f"{KO.get(b['item'], b['item'])} {b['rewQty']/b['qty']:.1f}" for b in r['board'] if b['rewItem'] == 'food') or '없음'
    hs = ' | '.join(str((r['hour'][it]['fixed'] or {}).get('take') or 0) for it in ['stone', 'wood', 'herb', 'fruit', 'fish', 'meat_game'])
    one = ' · '.join(str(tk(r, it + ':1')) for it in ['stone', 'wood', 'herb', 'fruit', 'fish', 'meat_game'])
    print(f"| {r['name']} · {r['sto']['food']:.0f} | {bd} | {hs} | {one} |")

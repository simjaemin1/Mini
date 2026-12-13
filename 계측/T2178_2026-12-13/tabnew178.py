# (러너 밖 · T2178) 새 세계 날 0 ~ N 게시판 — hook178req 줄(open/close)로 날마다 열린 부탁 · 마을 수 · 품목
import json, sys, collections
L = [json.loads(l) for l in open(sys.argv[1]) if '"k"' in l]
N = int(sys.argv[2]) if len(sys.argv) > 2 else 10
openq = {}; first = None; print('| 날 | 새로 섬 | 거둠 | 열린 줄(날 끝) | 부탁 있는 마을 | 곡식 삯 줄 | 품목 |'); print('|---|---|---|---|---|---|---|')
for d in range(0, N + 1):
    o = [x for x in L if x['day'] == d and x['k'] == 'open']; c = [x for x in L if x['day'] == d and x['k'] == 'close']
    for x in c: openq.pop((x['vid'], x['item']), None)
    for x in o: openq[(x['vid'], x['item'])] = x
    if o and first is None: first = d
    it = collections.Counter(x['item'] for x in openq.values())
    print(f"| {d} | {len(o)} | {len(c)} | {len(openq)} | {len({k[0] for k in openq})} | {sum(1 for x in openq.values() if x['ri'] == 'food')} | {', '.join(f'{k} {v}' for k, v in it.most_common(6))} |")
print(f'\n첫 부탁 날 {first} · 첫날 선 것: ' + '; '.join(f"vid {x['vid']} {x['item']} {x['q']} → {x['ri']} {x['rq']}" for x in L if x['k'] == 'open' and x['day'] == first))

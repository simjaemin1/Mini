#!/usr/bin/env python3
# T1830 풀린 귀환 몸 표 — t1830-rel.cjs json 여럿. 쓰기: t1830-rel-table.py <json> ...
import json, sys, statistics
for f in sys.argv[1:]:
    for r in json.load(open(f))['rel']:
        B = r['bodies']; dh = [b['dHome'] for b in B if b['dHome'] is not None]; W = [b['writes'] for b in B]
        w3 = [b['w300'][2] for b in B if b.get('w300')]; rel3 = [b['dHome'] for b in B if b.get('w300')]
        print('W%s %s | 날 %s | T1089 %s · 장부 끝 뒤 걸음 %s | 몸 %d | 마을 몸 명부 %d · HP 가득 %d | 풀린 자리 집 점 가운데 %s · 최대 %s · 2칸 밖 %d | 뒤 자리 쓰기 가운데 %s · 최대 %s | 한 쓰기 2칸 넘게 뜀 %d | 300번 쓴 몸 %d: 풀릴 때 %s → 300번째 %s' % (
            r['wid'], r['atk'], r['day'], r['walk'], r['done'], len(B), sum(b['inNpcs'] for b in B), sum(b['hp'] == b['maxHp'] for b in B),
            round(statistics.median(dh), 1) if dh else '-', round(max(dh), 1) if dh else '-', sum(1 for v in dh if v > 2),
            statistics.median(W) if W else '-', max(W) if W else '-', sum(len(b['jumps']) for b in B), len(w3),
            round(statistics.median(rel3), 1) if rel3 else '-', round(statistics.median(w3), 1) if w3 else '-'))

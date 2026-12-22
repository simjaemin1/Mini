# T2330 걷기 표 — python3 walk.py <이름=run.json> …  걸음 한 번(먼 물 · 길 답)이 다음 손짓까지 걸린 초 · 40초 넘는 걸음 수 · 낚을 물까지 걷는 구간마다 [떠난 거리 걸음 → 첫 던지기까지 분]
import json, re, sys
print('| 판 | 마을 | 걸음 수 | 걸음 중앙 초 | 가장 긴 걸음 초 | 40초 넘는 걸음 | 걸음에 쓴 분 | 첫 먹기 분 | 던지기 | 낚음 | 낚을 물 구간(걸음 → 분) |\n|---|---|---|---|---|---|---|---|---|---|---|')
for a in sys.argv[1:]:
    n, p = a.split('=', 1)
    for r in json.load(open(p))['guests']:
        if r.get('err'): print('|', n, '|', r['vname'], '| 오류 |'); continue
        A = r['acts']; W = [y['sec'] - x['sec'] for x, y in zip(A, A[1:]) if re.match(r'걸음 물가로|길 답', x['acts'][-1])]; W.sort()
        T = []; st = None
        for s in r['segs']:
            g = s['guide']; m = re.search(r'(?:물가는|낚을 물은) .*?(\d+)걸음입니다', g)
            if m and '낚싯줄을 던지' in g and st is None: st = (s['start'], int(m.group(1)))
            if st and (c := next((q for q, _ in r.get('casts', []) if st[0] <= q <= s['end']), None)): T.append((st[1], round((c - st[0]) / 60, 1))); st = None
        if st: T.append((st[1], '못 닿음 %.1f' % ((r['segs'][-1]['end'] - st[0]) / 60)))
        T = [t for t in T if t[0] >= 10]
        print('|', n, '|', r['vname'], '|', len(W), '|', W[len(W) // 2] if W else '-', '|', W[-1] if W else '-', '|', sum(w >= 40 for w in W), '|', round(sum(W) / 60, 1), '|', round(r['ms'].get('먹기', 0) / 60, 1) or '못 먹음', '|', len(r.get('casts', [])), '|', len(r.get('catches', [])), '|', ' · '.join(f'{a}→{b}' for a, b in T[:14]) or '-', '|')

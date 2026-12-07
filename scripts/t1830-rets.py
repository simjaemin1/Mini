#!/usr/bin/env python3
# T1830 표 가 — 있는 판 기록(t1813 관찰기 json)의 귀환마다: 걸어 돌아옴(집 점 있음) · 몸 수 · 마지막 몸 줄(풀리기 ≤ 300틱 앞)에서 집 점 2칸 밖 몸 · 집 점까지 가운데 · 최대 · 장부 끝 여부.
# 쓰기: t1830-rets.py <팔 이름>=<json 여럿 쉼표> ...
import json, sys, statistics
for arg in sys.argv[1:]:
    name, files = arg.split('=', 1); R = {}
    for f in files.split(','):
        for r in json.load(open(f))['rets']: R[(r['wid'], r['d0'], r.get('atk'))] = r
    for k, r in sorted(R.items(), key=lambda kv: (kv[1]['d0'], kv[1]['wid'])):
        U = r.get('units') or []; d = [u['dHome'] for u in U if u.get('dHome') is not None]
        walk = r.get('home') is not None
        tail = (r['calls'] - (r.get('snapCall') or 0)) if r.get('snapCall') else None
        print('%s | W%s %s | 날 %s→%s | 걸음 %s | 몸 %d | 부름 %d · 마지막 몸 줄 %s틱 앞 | 장부 %s/%s | 집 점 2칸 밖 %s | 가운데 %s · 최대 %s | 살아 있음 %s' % (
            name, r['wid'], r['atk'], r['d0'], r.get('d1'), 'T1089' if walk else '아님', len(U), r['calls'], tail, r.get('prog'), r.get('len'),
            sum(1 for v in d if v > 2) if d else '-', round(statistics.median(d), 1) if d else '-', round(max(d), 1) if d else '-', r.get('alive')))

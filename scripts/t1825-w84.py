#!/usr/bin/env python3
# T1825 덧붙임 — 귀환 대형(W 번호) 집 점 거리 줄 · 지휘 몸 자리 줄 · 장부 · 걸음. 쓰기: t1825-w84.py <t1813.json> <wid>
import json, sys, statistics
o = json.load(open(sys.argv[1])); wid = int(sys.argv[2])
for r in o['rets']:
    if r['wid'] != wid: continue
    tl, ul = r.get('tl', []), r.get('ul', [])
    print('귀환 W%d %s 몸 %d 부름 %d 날 %s→%s 길 %.0f px · 장부 prog %s · 살아 있음 %s' % (wid, r['atk'], r['n'], r['calls'], r['d0'], r['d1'], r['len'], r['prog'], r['alive']))
    if tl:
        w = tl[-1][12]; print('걸음 %.3f 칸/틱 = %.2f px/틱 · 남은 길(첫 줄 부름 %d) %.0f px → %.0f 틱' % (w, w * 32, tl[0][0], r['len'] - tl[0][6], (r['len'] - tl[0][6]) / (w * 32)))
        print('부름 | 날 | 걷는 점 T.p | 장부 prog | done | prevD | 지휘→집 칸')
        for row in [x for x in tl if x[0] >= r['calls'] - 3000][::10] + tl[-1:]:
            print('%d | %d | %.0f | %.0f | %s | %s | %.2f' % (row[0], row[1], row[6], row[8], row[9], row[10], row[11]))
    print('부름 | 몸 집 점 거리(칸) 가운데 · 최대 · 2칸 밖 몸')
    for c, ds in [x for x in ul if x[0] >= r['calls'] - 3300]:
        d = [v for v in ds if v is not None]; print('%d | %.1f · %.1f · %d' % (c, statistics.median(d), max(d), sum(1 for v in d if v > 2)))

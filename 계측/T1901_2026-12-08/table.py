#!/usr/bin/env python3
# T1901 표 — 팔(/tmp/t1797/<팔>)마다: 도적 표(30날 덩이) · 마을 표(날 1,190 · 1,250) · 만남 호위 나눔. 쓰기: table.py B0 B1 B2 B3
import json, glob, re, sys, os, statistics, math
from datetime import datetime
VC = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'vcells.json')))
def load(a):
    D = '/tmp/t1797/' + a; L = []
    for f in sorted(glob.glob(D + '/seg-*.json.t1901.jsonl')):
        for line in open(f):
            o = json.loads(line)
            if 'day' in o: L.append(o)
    days = {}
    for o in L: days[o['day']] = o
    meets = [m for o in L for m in o['meets']]
    rows = []
    for f in sorted(glob.glob(D + '/seg-*.json.t1738.json')): rows += json.load(open(f))['rows']
    rows = {r[0]: r for r in rows}
    war = {}
    for Lf in sorted(glob.glob(D + '/seg-*.log')):
        for line in open(Lf, errors='replace'):
            m = re.search(r'전쟁 day (\d+): 선포 (\d+).*?사상 (\d+)', line)
            if m: war[int(m.group(1))] = (int(m.group(2)), int(m.group(3)))
    sam = []; sf = '/tmp/t1813-samples-%s.txt' % a
    if os.path.exists(sf):
        for line in open(sf):
            m = re.match(r'(\S+) · .*econ 날 (\d+)', line)
            if m: sam.append((datetime.fromisoformat(m.group(1).replace('Z', '+00:00')), int(m.group(2))))
    first = {}
    for t, d in sam: first.setdefault(d, t)
    sec = {d: (first[d + 1] - first[d]).total_seconds() for d in first if d + 1 in first}
    return days, meets, rows, war, sec
def near(c):
    if not c: return None
    return round(min(math.hypot(c[0] - x, c[1] - y) for x, y in VC.values()))
BL = [(1131, 1160), (1161, 1190), (1191, 1220), (1221, 1250)]
for a in sys.argv[1:]:
    days, meets, rows, war, sec = load(a)
    if not days: print('==', a, '자료 없음'); continue
    print('==', a, '날', min(days), '→', max(days))
    print('| 덩이 | 단 수(끝) | 단 사람(끝) | 새 단 | 굶어 흩어짐 | 도적 굶어 죽음 | 단 비축 가운데 | 사냥·채집 먹을 것 | 장물 양 | 약탈(털림) | 격퇴 | 털린 짐 | 행상 피살 | 소굴 ↔ 가장 가까운 마을(칸) |')
    for b0, b1 in BL:
        ds = [d for d in sorted(days) if b0 - 1 <= d <= b1]
        if len(ds) < 2: continue
        A, B = days[ds[0]], days[ds[-1]]; sa, sb = A['st'], B['st']
        g = B['gangs']; foods = [x['food'] for x in g]
        f4 = lambda s, k: ((s.get('t1404') or {}).get(k) or 0)
        dv = sorted(set(near(x.get('camp')) for x in g if x.get('camp')))
        print('| %d ~ %d | %d | %d | %d | %d | %d | %s | %.1f | %.1f | %d | %d | %.1f | %d | %s |' % (b0, ds[-1], len(g), sum(x['n'] for x in g),
            (sb.get('denForm') or 0) - (sa.get('denForm') or 0),
            (sb.get('disband') or 0) - (sa.get('disband') or 0), (sb.get('starve') or 0) - (sa.get('starve') or 0),
            ('%.1f' % statistics.median(foods)) if foods else '–', f4(sb, 'fgFood') - f4(sa, 'fgFood'), (sb.get('lootAmt') or 0) - (sa.get('lootAmt') or 0),
            B['tr']['raided'] - A['tr']['raided'], B['tr']['rep'] - A['tr']['rep'], B['tr']['lost'] - A['tr']['lost'], B['tr']['killed'] - A['tr']['killed'], dv or '–'))
    esc = {}
    for m in meets:
        k = '0' if m['esc'] == 0 else '1' if m['esc'] == 1 else '2+'
        e = esc.setdefault(k, [0, 0, 0, 0]); e[0] += 1; e[1] += m['dr']; e[2] += m['dk']; e[3] += m['drep']
    print('  만남 호위 나눔(만남 · 털림 · 행상 피살 · 격퇴):', {k: esc[k] for k in sorted(esc)})
    for D in (1190, 1250):
        if D not in rows: continue
        r0, r = rows[min(rows)], rows[D]
        dp = r[1] - r0[1]; ddead = r[7] - r0[7]; dem = r[8] - r0[8]
        ss = [sec[d] for d in sec if min(rows) <= d < D]
        w0, w1 = war.get(min(war), (0, 0)), war.get(D, war.get(max(k for k in war if k <= D), (0, 0)))
        print('  날 %d: 사람 %d(%+d) · 출생(ΔN+죽음+떠남) %d · 굶어 죽음 누계 %d(%+d) · 빈 마을 %d · 떠남 %+d · 싸움 사상 %+d · 선포 %+d · 떠난 캐러밴 %+d · 하루 초 가운데 %s' % (
            D, r[1], dp, dp + ddead + dem, r[5], r[5] - r0[5], r[4], dem, w1[1] - w0[1], w1[0] - w0[0],
            days.get(D, days[max(d for d in days if d <= D)])['tr']['arr'] - days[min(days)]['tr']['arr'], ('%.0f' % statistics.median(ss)) if ss else '–'))

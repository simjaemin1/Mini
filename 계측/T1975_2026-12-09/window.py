#!/usr/bin/env python3
# T1975 창 — 굶기 앞 100날: 광산1 로 든 먹을 것(제 귀환 짐 + 남이 판 짐 · 떠날 때 계획 양) ↔ 털려 잃은 먹을 것 · 잃은 짐 전부(낱개) ↔ 제가 내보낸 짐
import re, sys, json
FOOD = {'food', 'fish', 'meat', 'cooked_food'}
log, V, d0, d1 = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4])
rd = re.compile(r'캐러밴#(\d+) 출발: (\S+)→(\S+) (\w+)×(\d+).*econ d(\d+)')
rr = re.compile(r'캐러밴#(\d+) 귀환 출발: (\S+)→(\S+) (\w+)×(\d+) — econ d(\d+)')
rw = re.compile(r'D(\d+) 캐러밴#(\d+)\((\S+)→(\S+) (가는 길|귀로)')
dep = {}; ret = {}; raid = []
for line in open(log, encoding='utf-8', errors='replace'):
    m = rd.search(line)
    if m: dep[m.group(1)] = (m.group(2), m.group(3), m.group(4), int(m.group(5)), int(m.group(6))); continue
    m = rr.search(line)
    if m: ret[m.group(1)] = (m.group(2), m.group(3), m.group(4), int(m.group(5)), int(m.group(6))); continue
    if '[도적]' in line:
        m = rw.search(line)
        if m and int(m.group(1)) > d0 and int(m.group(1)) <= d1 and V in (m.group(3), m.group(4)): raid.append((m.group(2), m.group(5), m.group(3), m.group(4)))
inF = sum(v[3] for v in dep.values() if v[1] == V and v[2] in FOOD and d0 < v[4] <= d1) + sum(v[3] for v in ret.values() if v[1] == V and v[2] in FOOD and d0 < v[4] <= d1)
outAll = sum(v[3] for v in dep.values() if v[0] == V and d0 < v[4] <= d1)
lostF = lostOwn = 0
for cid, leg, a, b in raid:
    c = dep.get(cid) if leg == '가는 길' else ret.get(cid)
    if not c: continue
    if c[2] in FOOD and ((leg == '가는 길' and b == V) or (leg == '귀로' and a == V)): lostF += c[3]
    if leg == '가는 길' and a == V: lostOwn += c[3]
print(json.dumps(dict(V=V, win='%d-%d' % (d0, d1), raids=len(raid), food_in=inF, food_lost=lostF, food_ratio=round(lostF / max(1, inF), 3), own_out=outAll, own_out_lost=lostOwn, own_ratio=round(lostOwn / max(1, outAll), 3)), ensure_ascii=False))

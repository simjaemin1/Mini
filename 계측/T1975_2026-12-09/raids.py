#!/usr/bin/env python3
# T1975 털림 줄 — 판 기록(sbc-*.log)에서 한 마을(V)이 닿은 캐러밴(제 것 · 그 마을로 오던 남의 것): 떠남 · 짐 · 털림(단 · 머릿수 · 길 · 결과) · 그 마을로 든 먹을 것 ↔ 털려 잃은 먹을 것
import re, sys, json, collections
FOOD = {'food', 'fish', 'meat', 'cooked_food'}
log, V = sys.argv[1], sys.argv[2]
dep = {}; ret = {}; raids = []; arrived = collections.Counter()
rd = re.compile(r'캐러밴#(\d+) 출발: (\S+)→(\S+) (\w+)×(\d+) 호위(\d+)')
rr = re.compile(r'캐러밴#(\d+) 귀환 출발: (\S+)→(\S+) (\w+)×(\d+)')
rw = re.compile(r'D(\d+) 캐러밴#(\d+)\((\S+)→(\S+) (가는 길|귀로) · 호위 (\d+) · 행복 ([\d.]+)\) ↔ 도적단#(\d+) (\d+)명 — (.*?) \[T1431')
rs = re.compile(r'D(\d+) 캐러밴#(\d+)\((\S+)→(\S+) (가는 길|귀로)[^)]*\) ↔ 도적단#(\d+) (\d+)명 — (.*)')
for line in open(log, encoding='utf-8', errors='replace'):
    m = rd.search(line)
    if m: dep[m.group(1)] = (m.group(2), m.group(3), m.group(4), int(m.group(5)), int(m.group(6))); continue
    m = rr.search(line)
    if m: ret[m.group(1)] = (m.group(2), m.group(3), m.group(4), int(m.group(5))); continue
    m = rw.search(line) or rs.search(line)
    if m and '[도적]' in line:
        g = m.groups()
        if len(g) == 10: d, cid, a, b, leg, esc, hap, gid, gn, out = g
        else: d, cid, a, b, leg, gid, gn, out = g; esc = None
        if V in (a, b):
            cargo = dep.get(cid) if leg == '가는 길' else ret.get(cid)
            raids.append(dict(d=int(d), id=int(cid), a=a, b=b, leg=leg, esc=esc and int(esc), gang=int(gid), n=int(gn), out=re.sub(r'\(세기.*?\)|[\d.]+', '', out).strip()[:40], cargo=cargo and cargo[2:4]))
# 그 마을로 든 먹을 것(제 캐러밴 귀환 짐 + 남이 팔러 온 짐) ↔ 털려 잃은 먹을 것
inF = sum(v[3] for k, v in dep.items() if v[1] == V and v[2] in FOOD) + sum(v[3] for k, v in ret.items() if v[1] == V and v[2] in FOOD)
lostF = 0
for r in raids:
    if r['cargo'] and r['cargo'][0] in FOOD and ((r['leg'] == '가는 길' and r['b'] == V) or (r['leg'] == '귀로' and r['a'] == V)): lostF += r['cargo'][1]
for r in raids: print(json.dumps(r, ensure_ascii=False))
print(json.dumps(dict(V=V, raids=len(raids), own=sum(1 for r in raids if r['a'] == V), toV=sum(1 for r in raids if r['b'] == V), food_in_planned=inF, food_lost=lostF, ratio=round(lostF / max(1, inF), 3), gangs=collections.Counter(r['gang'] for r in raids), pairs=collections.Counter('|'.join(sorted((r['a'], r['b']))) for r in raids)), ensure_ascii=False, default=str))

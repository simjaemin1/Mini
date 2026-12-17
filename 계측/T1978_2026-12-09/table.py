#!/usr/bin/env python3
# T1978 표 — 판 폴더(sbc-*/) 하나마다: 사람 · 굶어 죽음 · 빈 · 약탈 수 · 광산1↔광산7 털림/오간 · 광산1 로 든 먹을 것 ↔ 털려 잃은 몫 · 광산1 굶어 죽음 · 광산1 이 먹을 것을 사 온 짝 수 · 세계 떠난 캐러밴 · 교역 먹을 것 합
# 쓰기: table.py <이름>=<판 폴더> ...
import re, sys, json, glob, os, collections
FOOD = {'food', 'fish', 'meat', 'cooked_food'}
V = '광산1'; PAIR = '광산1|광산7'
rd = re.compile(r'캐러밴#(\d+) 출발: (\S+)→(\S+) (\w+)×(\d+) 호위(\d+).*econ d(\d+)')
rr = re.compile(r'캐러밴#(\d+) 귀환 출발: (\S+)→(\S+) (\w+)×(\d+)')
rw = re.compile(r'D(\d+) 캐러밴#(\d+)\((\S+)→(\S+) (가는 길|귀로)[^)]*\) ↔ 도적단#(\d+) (\d+)명')
rl = re.compile(r'D(\d+) 약탈 (\S+)→(\S+) (\w+) ([\d.]+) → 단#')
def one(name, D):
    P = os.path.basename(glob.glob(D + '/sbc-*.fd-deaths.json')[0]).replace('.fd-deaths.json', '')
    J = json.load(open(f'{D}/{P}.json')); F = json.load(open(f'{D}/{P}.fd-deaths.json'))
    L = [json.loads(l) for l in open(f'{D}/{P}.json.t1948.jsonl') if l.startswith('{"day"')]
    Ed = [json.loads(l) for l in open(f'{D}/{P}.json.t1927d.jsonl') if l.startswith('{"day"')]
    dep = {}; ret = {}; nDep = 0; raids = 0; pairR = 0; pairD = 0; loot = []; foodIn = 0; srcs = collections.Counter(); lostF = 0
    for line in open(f'{D}/{P}.log', encoding='utf-8', errors='replace'):
        m = rd.search(line)
        if m:
            cid, a, b, res, amt = m.group(1), m.group(2), m.group(3), m.group(4), int(m.group(5)); dep[cid] = (a, b, res, amt); nDep += 1
            if '|'.join(sorted((a, b))) == PAIR: pairD += 1
            if b == V and res in FOOD: foodIn += amt; srcs[a] += 1
            continue
        m = rr.search(line)
        if m:
            cid, a, b, res, amt = m.group(1), m.group(2), m.group(3), m.group(4), int(m.group(5)); ret[cid] = (a, b, res, amt)
            if b == V and res in FOOD and amt > 0: foodIn += amt; srcs[a] += 1
            continue
        if '[도적]' not in line: continue
        m = rw.search(line)
        if m:
            raids += 1
            if '|'.join(sorted((m.group(3), m.group(4)))) == PAIR: pairR += 1
            continue
        m = rl.search(line)
        if m and m.group(4) in FOOD:
            a, b = m.group(2), m.group(3)   # 약탈 줄: 털린 캐러밴 화주 → 맞은편
            # 광산1 로 들 먹을 것: 남이 광산1 로 가져오던 짐(가는 길) 또는 광산1 캐러밴이 받아 오던 값(귀로)
            if b == V or a == V: lostF += float(m.group(5)) if (b == V or a == V) else 0
    last = L[-1]['V']
    return dict(arm=name, pop=J['eight']['pop'], starve=F['fdDeadTot'], empty=J['empty'], raids=raids, pair=f'{pairR}/{pairD}',
                g1In=foodIn, g1Lost=round(lostF), g1Starve=last.get(V, [0] * 8)[4], g1Src=len(srcs), g1SrcTop=srcs.most_common(4),
                dep=nDep, tradeFood=round(max(e['fi'] for e in Ed)) if Ed else None)
rows = []
for a in sys.argv[1:]:
    n, d = a.split('=', 1); d = glob.glob(d.rstrip('/') + '/sbc-*/')[0]
    rows.append(one(n, d.rstrip('/')))
for r in rows: print(json.dumps(r, ensure_ascii=False))

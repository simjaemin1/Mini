#!/usr/bin/env python3
# T1890 날 표 — 팔 폴더(/tmp/t1797/<팔>)의 마디 로그 전쟁 줄 + t1813 days · 교전 + 30초 표본 하루 초. 쓰기: day-table.py J0 J1
import json, glob, re, sys, os
from datetime import datetime
def arm(a):
    D = '/tmp/t1797/' + a; war = {}
    for L in sorted(glob.glob(D + '/seg-*.log')):
        for line in open(L, errors='replace'):
            m = re.search(r'전쟁 day (\d+): 선포 (\d+).*?전투 (\d+)\(공승(\d+)/방승(\d+)\) 사상 (\d+).*?활성 (\d+).*?실체 몸 (\d+) 교전 (\d+)', line)
            if m: war[int(m.group(1))] = tuple(int(v) for v in m.groups()[1:])
    segf = {}
    for f in sorted(glob.glob(D + '/seg-*.json.t1813.json')):
        s = int(re.search(r'seg-(\d+)', f).group(1)); o = json.load(open(f))
        segf[s] = [(x['wid'], x['atk'], x['def'], x['notReadyMax'], x['state'], x['live'], x['deadA'], x['deadB'], x.get('blkSlotBodies')) for x in o['fights']]
    sam = []; sf = '/tmp/t1813-samples-%s.txt' % a
    if os.path.exists(sf):
        for line in open(sf):
            m = re.match(r'(\S+) · .*econ 날 (\d+)', line)
            if m: sam.append((datetime.fromisoformat(m.group(1).replace('Z', '+00:00')), int(m.group(2))))
    first = {}
    for t, d in sam: first.setdefault(d, t)
    sec = {d: (first[d + 1] - first[d]).total_seconds() for d in first if d + 1 in first}
    return war, segf, sec
for a in sys.argv[1:]:
    war, segf, sec = arm(a)
    print('==', a, '| 날 | 활성 전쟁 | 실체 몸 | 실체 교전 | 사상 누계 | 전투(공/방) | 선포 | 하루 초(30초 표본) |')
    for d in sorted(war):
        w = war[d]; print('| %d | %d | %d | %d | %d | %d(%d/%d) | %d | %s |' % (d, w[5], w[6], w[7], w[4], w[1], w[2], w[3], w[0], ('%.0f' % sec[d - 1]) if (d - 1) in sec else '–'))
    for s in sorted(segf): print('  마디', s, '교전(wid 공→방 못모임최대 국면 살아있음 사상A 사상B 막힌슬롯몸):', segf[s])

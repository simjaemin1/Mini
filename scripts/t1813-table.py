#!/usr/bin/env python3
# T1813 표 — 팔 폴더(/tmp/t1797/<팔>)마다 교전 한 줄 · 귀환 · 세계 줄. 쓰기: t1813-table.py FA FB C3
import json, glob, os, re, sys, statistics
def load(arm):
    D = '/tmp/t1797/' + arm
    segs = sorted(glob.glob(D + '/seg-*.json.t1813.json')) + glob.glob(D + '/%s-1020.json.t1813.json' % arm.lower())
    fights, rets = {}, {}
    for f in segs:
        o = json.load(open(f))
        for x in o['fights']: fights[(x['wid'], x['d0'], x['atk'], x['def'], x.get('startA'), x.get('startB'))] = x
        for x in o['rets']: rets[(x['wid'], x['d0'])] = x
    logs = sorted(glob.glob(D + '/seg-*.log'))
    war = []
    for L in logs:
        for line in open(L, errors='replace'):
            m = re.search(r'전쟁 day (\d+): 선포 (\d+).*?전투 (\d+)\(공승(\d+)/방승(\d+)\) 사상 (\d+).*?활성 (\d+).*?실체 몸 (\d+) 교전 (\d+)', line)
            if m: war.append(tuple(int(v) for v in m.groups()))
    rows = []
    for f in sorted(glob.glob(D + '/seg-*.json.t1738.json')):
        rows += json.load(open(f))['rows']
    rows = sorted({r[0]: r for r in rows}.values())
    sam = []
    sf = '/tmp/t1813-samples-%s.txt' % arm
    if os.path.exists(sf):
        for line in open(sf):
            m = re.match(r'(\S+) · .*econ 날 (\d+)', line)
            if m: sam.append((m.group(1), int(m.group(2))))
    return fights, rets, war, rows, sam
def secs(sam):
    from datetime import datetime
    first = {}
    for t, d in sam:
        if d not in first: first[d] = datetime.fromisoformat(t.replace('Z', '+00:00'))
    ds = sorted(first); out = []
    for a, b in zip(ds, ds[1:]):
        if b == a + 1: out.append((first[b] - first[a]).total_seconds())
    return out
for arm in sys.argv[1:]:
    fights, rets, war, rows, sam = load(arm)
    print('==', arm)
    for k, x in sorted(fights.items(), key=lambda kv: (kv[1]['d0'], kv[1]['wid'])):
        form = ('%d' % x['formTicks']) if x.get('formTicks') is not None else ('접촉 먼저' if x.get('engaged') else '안 모임')
        print('교전 d%s W%s %s→%s 편성 A%s/B%s 전진%s 모임틱 %s 못모임최대 %s 무접촉틱최대 %s 끝 %s(live %s) 사상 A%s B%s 막힌슬롯 %s 되풀이몸 %s(%s)' % (x['d0'], x['wid'], x['atk'], x['def'], x.get('startA'), x.get('startB'), x.get('advSide'), form, x.get('notReadyMax'), x.get('noContactMaxT'), x.get('state'), x.get('live'), x.get('deadA'), x.get('deadB'), x.get('blkSlotBodies'), x.get('loopBodies'), x.get('loops')))
        t5 = x.get('t1825')   # [T1825] 옮긴 표적(대형이 나눈 벌 · 최대)
        if t5:
            ds = sorted(t5.get('ds') or [])
            print('   T1825 벌 %d 막힌슬롯최대 %d 옮김최대 %d 못얻음 %d(나선 %s · 원점막힘 %s) 원점막힘벌 %d 씨옮김벌 %s · 옮긴끼리 SEP %d GAP %d FORM %d · 다른표적과 SEP %d GAP %d · 안이어짐 %d · 옮긴거리 가운데 %s 최대 %s' % (t5['assigns'], t5['blkMax'], t5['movedMax'], t5['miss'], t5.get('missSpot', '?'), t5.get('missOrigin', '?'), t5['originBlk'], t5.get('seedMoved', 0), t5['pSep'], t5['pGap'], t5['pForm'], t5['rSep'], t5['rGap'], t5['unconn'], ds[len(ds) // 2] if ds else '-', ds[-1] if ds else '-'))
    for k, r in sorted(rets.items()):
        U = r.get('units') or []
        far = [u for u in U if (u.get('dT') or 0) > 2]
        print('귀환 d%s→d%s W%s %s 몸 %s 살아있음 %s prog %s/%s 부름 %s · 제 자리 2칸 밖 %d 몸 %s 되풀이 %s' % (r['d0'], r.get('d1'), r['wid'], r['atk'], len(U), r.get('alive'), r.get('prog'), r.get('len'), r.get('calls'), len(far), [(u['at'], u['dT'], u['dHome'], u['tgtBlk'], u['f'], u['s']) for u in far[:4]], r.get('loops')))
    if war:
        a, b = war[0], war[-1]
        print('세계 전쟁줄 날 %d→%d 선포 %d→%d 전투 %d→%d(공승 +%d 방승 +%d) 사상 %d→%d 마지막 활성 %d 실체몸 %d 교전 %d' % (a[0], b[0], a[1], b[1], a[2], b[2], b[3] - a[3], b[4] - a[4], a[5], b[5], b[6], b[7], b[8]))
    if rows:
        print('세계 날 %d→%d 사람 %d→%d 굶어죽음 누계 %d→%d 떠남 %d→%d' % (rows[0][0], rows[-1][0], rows[0][1], rows[-1][1], rows[0][5], rows[-1][5], rows[0][8], rows[-1][8]))
    s = secs(sam)
    if s: print('하루초 n %d 가운데 %.0f 최대 %.0f' % (len(s), statistics.median(s), max(s)))

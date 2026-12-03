#!/usr/bin/env python3
# 코너 판 요약 — 인자: 결과 폴더. 엔진 × 팔 json(corner-<engine>-<arm>.json) 을 읽어 옮김마다 표를 낸다.
import json, sys, os, glob
D = sys.argv[1]
def load(e, a):
    p = os.path.join(D, f'corner-{e}-{a}.json')
    return json.load(open(p)) if os.path.exists(p) else None
rows = []; worst = {}
for e in ('webkit', 'chrome'):
    off, on = load(e, 'off'), load(e, 'on')
    if not on: continue
    for i, m in enumerate(on['moves']):
        f = m['fin']; fo = off['moves'][i]['fin'] if off and len(off['moves']) > i else None
        ref = set(f['fin']) & set(fo['fin']) if fo else set(f['fin'])
        def stats(fin, arm_m):
            a = fin['arr']; ts = [a.get(i) for i in ref]
            miss = sum(1 for t in ts if t is None)
            vals = [t for t in ts if t is not None]
            tall = max(vals) if vals else 0
            sn = fin['tNoticeMs'] if fin['tNoticeMs'] is not None else 0
            fr = [x for x in fin['frames'] if sn <= x < tall]
            held = sum(1 for t in ts if t == 0)
            w = None
            b10 = next((b for t, b, q in arm_m['wire'] if t >= 10000), None)
            return dict(n=len(ref), held=held, miss=miss, tall=tall, snap=sn, tall_from_snap=max(0, tall - sn), framesMiss=len(fr), sync=fin['syncMs'], b10=b10, btot=arm_m['wireTotal'], spawnN=fin['spawn']['n'], spawnMsgs=fin['spawn']['msgs'])
        so = stats(fo, off['moves'][i]) if fo else None
        sn_ = stats(f, m)
        rows.append((e, m['name'], so, sn_))
for e, name, so, sn in rows:
    print(f"{e:7} {name:6} ref={sn['n']:4} | 켬: 받은-전 {sn['held']:4} 빠짐 {sn['miss']:3} 다-들어옴 {sn['tall']:6}ms (쪽지 {sn['snap']}ms → {sn['tall_from_snap']}ms) 빠진프레임 {sn['framesMiss']:4} 위치맞춤 {sn['sync']}ms 선바이트 +10s {sn['b10']} 총 {sn['btot']} spawn {sn['spawnN']}채/{sn['spawnMsgs']}묶음"
          + (f" || 끔: 받은-전 {so['held']} 빠짐 {so['miss']} 다 {so['tall']}ms 프레임 {so['framesMiss']} 총 {so['btot']} spawn {so['spawnN']}채" if so else ''))

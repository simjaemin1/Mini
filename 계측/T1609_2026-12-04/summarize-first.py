#!/usr/bin/env python3
# T1609 (1) 첫 그림 표 — 결과/first-<엔진>-<팔>-<반복>.json → 마크다운(칸마다 가운데 값 · 원값 · 팔 증거)
import json, glob, os, statistics, sys
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '결과')
ENGS = ('webkit', 'chrome'); ARMS = ('off', 'on')
def load(e, a):
    out = []
    for p in sorted(glob.glob(os.path.join(D, f'first-{e}-{a}-*.json'))):
        try: d = json.load(open(p))
        except Exception: continue
        if d.get('err') or not d.get('sec') or d['sec'].get('frame1') is None: continue
        out.append(d)
    return out
def med(xs): xs = [x for x in xs if x is not None]; return statistics.median(xs) if xs else None
def f(x, n=2): return '-' if x is None else (f'{x:.{n}f}' if isinstance(x, float) else str(x))
rows = {}
for e in ENGS:
    for a in ARMS:
        r = load(e, a)
        rows[(e, a)] = dict(n=len(r), sec=med([x['sec']['frame1'] for x in r]), wire=med([x['wire']['KBtoFrame1'] for x in r]), kb=med([x['welcomeKB'] for x in r]), msgs=med([x['msgsToFrame1'] for x in r]),
                            raw=[(x['sec']['frame1'], x['wire']['KBtoFrame1'], x['welcomeKB'], x['msgsToFrame1']) for x in r], bld=[(x.get('welStat') or {}).get('bld') for x in r], terr=[(x.get('welStat') or {}).get('terrain') for x in r], hf=[(x.get('welStat') or {}).get('hfHit') for x in r], welsec=med([x['sec']['welcome'] for x in r]))
out = ['### 첫 그림 — 홀더 없는 새 세계 · 가운데 값(세 번) · 느린 중계 42.5 KB/s · 칸 = 누름→첫 그림 초 / 선 위 KB(누름~첫 그림) / welcome KB / 첫 그림까지 통 수\n',
       '| 엔진 | 끔(`T1529_WELCOME_BOX=0`) | 켬(기본) | 켬−끔 | ★ |', '|---|---|---|---|---|']
for e in ENGS:
    o, n = rows[(e, 'off')], rows[(e, 'on')]
    def cell(r): return f"{f(r['sec'])}초 / {f(r['wire'],1)} KB / {f(r['kb'],1)} KB / {f(r['msgs'],0)}통 (n={r['n']})"
    def dlt(k, nd=2):
        return '-' if o[k] is None or n[k] is None else f"{n[k]-o[k]:+.{nd}f}"
    star = [lab for k, lab in (('sec', '초'), ('wire', '선위KB'), ('kb', 'welcomeKB'), ('msgs', '통')) if o[k] is not None and n[k] is not None and n[k] > o[k] * (1.0 if k != 'sec' else 1.0)]
    out.append(f"| {e} | {cell(o)} | {cell(n)} | 초 {dlt('sec')} · 선위 {dlt('wire',1)} KB · welcome {dlt('kb',1)} KB · 통 {dlt('msgs',0)} | {'★ ' + ','.join(star) if star else ''} |")
out.append('\n### 판마다 원값 (첫 그림 초, 선 위 KB, welcome KB, 통)\n')
out.append('| 엔진 | 팔 | 원값 | 증거: welcome 건물 수 | 지형 통째 | hfHit |'); out.append('|---|---|---|---|---|---|')
for e in ENGS:
    for a in ARMS:
        r = rows[(e, a)]
        out.append(f"| {e} | {'끔' if a=='off' else '켬'} | {'; '.join('(%s, %s, %s, %s)' % t for t in r['raw'])} | {r['bld']} | {r['terr']} | {r['hf']} |")
print('\n'.join(out))

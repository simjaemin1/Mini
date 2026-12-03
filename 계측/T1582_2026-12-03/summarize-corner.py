#!/usr/bin/env python3
# T1582 코너 요약 — 인자: 결과 폴더. corner-<engine>-<arm>.json → 마크다운 표(옮김 3 + 되살아남 1 · 첫 그림 · 렉 보고)
import json, sys, os
D = sys.argv[1]
ARMS = ('off', 'on', 'on-v2', 'old'); ENGS = ('chrome', 'webkit')
def load(e, a):
    p = os.path.join(D, f'corner-{e}-{a}.json')
    return json.load(open(p)) if os.path.exists(p) else None
def gap10(fin, sn):
    return sum(m for t, m in fin['gap'] if sn <= t < sn + 10000)
def wsent(wire, sn):
    return next((b for t, b, q in wire if t >= sn), None)
def stats(fin, ref, resp=False):
    a = fin['arr']; ts = [a.get(i) for i in ref]
    miss_never = sum(1 for t in ts if t is None); vals = [t for t in ts if t is not None]
    tall = max(vals) if vals else 0
    sn = fin['tNoticeMs'] if fin['tNoticeMs'] is not None else 0
    held0 = sum(1 for t in ts if t == 0)
    late = sum(1 for t in ts if t is None or t > sn)          # 쪽지 때 아직 없던 것
    fr = [x for x in fin['frames'] if sn <= x < max(tall, sn)]
    return dict(n=len(ref), notheld=len(ref) - held0, late=late, never=miss_never, tall=tall, sn=sn, after=max(0, tall - sn), fr=len(fr),
                sync=fin['syncMs'], gap=gap10(fin, sn), spN=fin['spawn']['n'], spM=fin['spawn']['msgs'], bytes=fin['bytes'], pre=fin.get('spawnPre'), post=fin.get('spawnPost'))
def pp(s):
    p = s.get('pre'); return '-' if not p else f"{p['msgs']}/{p['chars']//1024}/{(s['wirePre'] or 0)//1024}"
def qq(s):
    p = s.get('post'); return '-' if not p else f"{p['msgs']}/{p['chars']//1024}"
LAB = {'off': 'off', 'on': 'on v1(청크마다 한 통·3c52252d2)', 'on-v2': 'on v2(이어 붙인 통·b7e499b2b)', 'old': 'old'}
rows = {}
for e in ENGS:
    off = load(e, 'off')
    for a in ARMS:
        r = load(e, a)
        if not r: continue
        for i, m in enumerate(r['moves']):
            fo = off['moves'][i]['fin'] if off and len(off['moves']) > i else m['fin']
            ref = set(m['fin']['fin']) & set(fo['fin'])
            s = stats(m['fin'], ref); s['name'] = m['name']; s['wirePre'] = wsent(m['wire'], s['sn']); rows[(e, a, 'tp', i)] = s
        if r.get('respawn') and r['respawn'].get('fin'):
            fo = off['respawn']['fin'] if off and off.get('respawn') and off['respawn'].get('fin') else r['respawn']['fin']
            f = r['respawn']['fin']; ref = set(f['fin']) & set(fo['fin'])
            s = stats(f, ref, True); s['wakeIn'] = (f['wake'] or {}).get('wakeInMs'); s['tWake'] = f['tWakeMs']
            s['late_note'] = (f['tNoticeMs'] - (f['tWakeMs'] + s['wakeIn'])) if (f['tNoticeMs'] is not None and f['tWakeMs'] is not None and s['wakeIn'] is not None) else None
            s['heldN'] = f['heldBeforeN']; s['wake'] = f['wake']; rows[(e, a, 'rs', 0)] = s
out = []
out.append('### 옮김(teleport_debug) — 화면 안 건물 · 쪽지 기준\n')
out.append('| 엔진 | 옮긴 곳 | 팔 | 기준 건물 | 받은-전 | 쪽지 때 없던 | 쪽지 지연(쪽지−옮김) ms | 쪽지 뒤 다 들어옴 ms | 빠진 채 그린 프레임 | 위치맞춤 ms | spawn 채/묶음 | 쪽지 앞 통수/글자KB/선위KB | 쪽지 뒤 통수/글자KB | 지형 틈(쪽지 뒤 10초) |\n|---|---|---|---|---|---|---|---|---|---|---|---|---|---|')
for e in ENGS:
    for i in range(3):
        for a in ARMS:
            s = rows.get((e, a, 'tp', i))
            if s: out.append(f"| {e} | {s['name']} | {LAB[a]} | {s['n']} | {s['n']-s['notheld']} | {s['late']}{'(못 받음 '+str(s['never'])+')' if s['never'] else ''} | {s['sn']} | **{s['after']}** | {s['fr']} | {s['sync']} | {s['spN']}/{s['spM']} | {pp(s)} | {qq(s)} | {s['gap']} |")
out.append('\n### 되살아남(진짜 길: 쓰러짐 → respawn_choice → down_wake → player_respawn)\n')
out.append('| 엔진 | 팔 | 깨어날 자리 | 전제: 깨어날 자리 화면 안 못 쥔 건물 / 기준 | 깨어남 때 없던 | 깨어남 뒤 다 들어옴 ms | 빠진 채 그린 프레임 | 지형 틈(10초) | 쪽지 늦어짐 ms | wakeInMs | spawn 채/묶음 |\n|---|---|---|---|---|---|---|---|---|---|---|')
for e in ENGS:
    for a in ARMS:
        s = rows.get((e, a, 'rs', 0))
        if s:
            w = s['wake'] or {}; vac = '' if (a == 'off' or s['notheld'] > 0) else ' **(빈 전제)**'
            out.append(f"| {e} | {LAB[a]} | {w.get('name')} ({w.get('x')},{w.get('y')}) | {s['notheld']} / {s['n']}{vac} | {s['late']}{'(못 받음 '+str(s['never'])+')' if s['never'] else ''} | **{s['after']}** | {s['fr']} | {s['gap']} | {s['late_note']} | {s['wakeIn']} | {s['spN']}/{s['spM']} |")
out.append('\n### 첫 그림 · 렉 보고\n')
out.append('| 엔진 | 팔 | 누름→welcome 초 | 누름→첫 그림 초 | 누름→입력 초 | 렉 보고(1차 입장) | 렉 보고(재입장) | 재입장 이어짐 | 판 시간 초 | 비고 |\n|---|---|---|---|---|---|---|---|---|---|')
for e in ENGS:
    for a in ARMS:
        r = load(e, a)
        if not r: continue
        sc = r.get('sec') or {}; rs = r.get('respawn') or {}
        l1 = r.get('lag1') or {}; l2 = rs.get('lag2') or {}
        out.append(f"| {e} | {LAB[a]} | {sc.get('welcome')} | {sc.get('frame1')} | {sc.get('input')} | {'예 ('+str(l1.get('atSec'))+'초)' if l1.get('appeared') else '아니오'} | {'예 ('+str(l2.get('atSec'))+'초)' if l2.get('appeared') else '아니오'} | {rs.get('resumeOk')} {rs.get('pos')} | {r.get('totalSec')} | {r.get('err') or ''} |")
print('\n'.join(out))

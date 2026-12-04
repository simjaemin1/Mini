#!/usr/bin/env python3
# (계측 · 제품 0) T1622 할 일 1 — 캐러밴 두 해 표: 판/runs/B_<팔>_<시드>/ 의 판 JSON · 훅 줄(.t1404.json) · 로그([T1431] 만남 줄)에서 카드 값을 뽑는다.
#   python3 표_캐러밴.py [runs 폴더=판/runs]   → 표_캐러밴.md   (TAGS=a,b 로 태그를 직접 줄 수 있다 · 기본 B_{off,rec}_{1020,7,42})
import json, glob, os, re, sys, statistics as st
D = os.path.dirname(os.path.abspath(__file__)); RUNS = sys.argv[1] if len(sys.argv) > 1 else os.path.join(D, '판', 'runs')
SEEDS = [1020, 7, 42]; ARMS = [('off', '끔'), ('rec', '권고')]
TAGS = os.environ.get('TAGS')
pat = re.compile(r'D(\d+) 캐러밴#(\d+)\(.*?(가는 길|귀로) · 호위 (\d+) · 행복 ([\d.]+)\) ↔ 도적단#(\d+) (\d+)명 — (.*) \[T1431\]')
def enc(tag):
    seen = set(); C = dict(n=0, e0=0, e0fled=0, eFled=0, fight=0, win=0, lost=0, draw=0, escD=0, banD=0, trD=0, lEscN=0, lEscD=0, lBanN=0, lBanD=0)
    for f in glob.glob(os.path.join(RUNS, tag, '*.log')):
        for line in open(f, encoding='utf-8', errors='replace'):
            m = pat.search(line)
            if not m or m.group(0) in seen: continue
            seen.add(m.group(0)); d, cid, leg, E, h, gid, G, res = m.groups(); E = int(E); G = int(G); C['n'] += 1
            fled = '달아났다' in res
            if E == 0:
                C['e0'] += 1; C['e0fled'] += fled
            if fled:
                if E: C['eFled'] += 1
                continue
            C['fight'] += 1; mm = re.search(r'쓰러짐 호위 (\d+) · 행상 (\d+) · 도적 (\d+)', res); e, t, b = (int(x) for x in mm.groups()) if mm else (0, 0, 0)
            C['escD'] += e; C['trD'] += t; C['banD'] += b
            if '물리쳤다' in res: C['win'] += 1; C['lBanN'] += G; C['lBanD'] += b
            elif '비겼다' in res: C['draw'] += 1
            else: C['lost'] += 1; C['lEscN'] += E; C['lEscD'] += e
    return C
def load(tag):
    d = os.path.join(RUNS, tag); fs = glob.glob(os.path.join(d, '*.t1404.json'))
    if not fs: return None
    j = json.load(open(fs[0], encoding='utf-8')); rj = None
    for f in glob.glob(os.path.join(d, '*.json')):
        if f.endswith('.t1404.json') or f.endswith('.t1622.json') or f.endswith('fd-deaths.json'): continue
        try: rj = json.load(open(f, encoding='utf-8')); break
        except Exception: pass
    return j, rj or {}
def row(tag):
    L = load(tag)
    if not L: return None
    j, rj = L; ix = {k: i for i, k in enumerate(j['wcols'])}; w = j['w']
    s = lambda k: round(sum((r[ix[k]] or 0) for r in w if k in ix and ix[k] < len(r)), 1) if k in ix else None
    last = w[-1]; e = enc(tag)
    return dict(tag=tag, day=last[ix['day']], pop=(rj.get('eight') or {}).get('pop', last[ix['pop']]), trKilled=rj.get('tradersKilled'), trD=e['trD'], foodImp=s('foodImp'), sent=s('sent'), cargoSent=s('cargoSent'),
        lootAmt=s('lootAmt'), lootN=s('lootN'), gangs=len(j.get('gangs') or []), peak=(rj.get('bandit') or {}).get('peak'), empty=rj.get('empty'), meet=e['n'], fled0=e['e0fled'], fledE=e['eFled'],
        fight=e['fight'], win=e['win'], lost=e['lost'], escD=e['escD'], banD=e['banD'], loseEsc=f"{e['lEscN']-e['lEscD']}/{e['lEscN']}", loseBan=f"{e['lBanN']-e['lBanD']}/{e['lBanN']}")
COLS = [('day', '날'), ('pop', '끝 인구'), ('trKilled', '행상 죽음'), ('foodImp', '닿은 짐(식량)'), ('cargoSent', '교역량(짐 양)'), ('sent', '보낸 캐러밴'), ('lootAmt', '도적이 뺏은 양'), ('lootN', '약탈 건'), ('gangs', '도적 단 수(만들어진)'), ('peak', '단 동시 최대'), ('empty', '빈 마을'),
        ('meet', '만남'), ('fled0', '혼자 달아남'), ('fledE', '호위 있고 달아남'), ('fight', '싸움'), ('win', '호위 이김'), ('lost', '짐 잃음'), ('escD', '쓰러짐 호위'), ('banD', '쓰러짐 도적'), ('loseEsc', '진 호위 살아 달아남'), ('loseBan', '진 도적 살아 달아남')]
out = ['# T1622 할 일 1 — 캐러밴 두 해(730날 · 서버 기준선 조건 · T1404 넷 + T1431) · 끔 → 권고(사기 팔 다 + k=0.45)', '', '| 시드 | 팔 | ' + ' | '.join(c[1] for c in COLS) + ' |', '|---|---|' + '---|' * len(COLS)]
R = {}
tags = [(t, '?', '?') for t in TAGS.split(',')] if TAGS else [(f'B_{a}_{sd}', sd, an) for sd in SEEDS for a, an in ARMS]
for tag, sd, an in tags:
    r = row(tag)
    if not r: out.append(f'| {sd} | {an} | (판 없음: {tag}) |' + ' |' * (len(COLS) - 1)); continue
    R[(sd, an)] = r; out.append(f'| {sd} | {an} | ' + ' | '.join(str(r[k]) for k, _ in COLS) + ' |')
out += ['', '### 끔 → 권고(시드별)', '', '| 시드 | 인구 끔비 | 행상 죽음 | 닿은 짐 | 교역량(짐 양) | 뺏은 양 | 도적 단 수 | 빈 마을 |', '|---|---|---|---|---|---|---|---|']
cmp = lambda a, b: f'{a} → {b}'
ratios = []
for sd in SEEDS:
    a, b = R.get((sd, '끔')), R.get((sd, '권고'))
    if not a or not b: continue
    rt = round(b['pop'] / a['pop'], 2) if a['pop'] else None; ratios.append(rt)
    out.append(f"| {sd} | {rt} | {cmp(a['trKilled'], b['trKilled'])} | {cmp(a['foodImp'], b['foodImp'])} | {cmp(a['cargoSent'], b['cargoSent'])} | {cmp(a['lootAmt'], b['lootAmt'])} | {cmp(a['gangs'], b['gangs'])} | {cmp(a['empty'], b['empty'])} |")
if ratios: out += ['', f'인구 끔비 {" · ".join(str(x) for x in ratios)}']
open(os.path.join(D, '표_캐러밴.md'), 'w', encoding='utf-8').write('\n'.join(out) + '\n'); print('\n'.join(out))

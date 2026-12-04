#!/usr/bin/env python3
# (계측 · 제품 0) T1622 할 일 2 — 전쟁 600일 표: 판/runs/W_<팔>_<시드>/ 의 훅 줄(.t1404.json 의 warEcon) + 전쟁훅 줄(.t1622.json).
#   python3 표_전쟁.py [runs 폴더=판/runs]   → 표_전쟁.md   (TAGS=a,b 로 태그를 직접 줄 수 있다 · 기본 W_{off,rec}_{1020,7,42})
import json, glob, os, sys, statistics as st
D = os.path.dirname(os.path.abspath(__file__)); RUNS = sys.argv[1] if len(sys.argv) > 1 else os.path.join(D, '판', 'runs')
SEEDS = [1020, 7, 42]; ARMS = [('off', '끔'), ('rec', '권고')]; TAGS = os.environ.get('TAGS')
def ld(tag, suf):
    fs = glob.glob(os.path.join(RUNS, tag, '*' + suf)); return json.load(open(fs[0], encoding='utf-8')) if fs else None
def pct(a, b): return round(100 * a / b) if b else None
def med(a): a = [x for x in a if x is not None]; return round(st.median(a), 1) if a else None
def row(tag):
    j = ld(tag, '.t1404.json'); h = ld(tag, '.t1622.json')
    if not j: return None
    we = j.get('warEcon') or {}; ix = {k: i for i, k in enumerate(j['wcols'])}; last = j['w'][-1]
    R = dict(tag=tag, day=last[ix['day']], decl=we.get('decl'), battle=we.get('battle'), atkWin=we.get('atkWin'), defWin=we.get('defWin'), cas=we.get('cas'), captured=we.get('captured'), assault=we.get('assault'), byCasus=we.get('byCasus'), hook=bool(h))
    if not h: return R
    F = h['fights']; R['hookErr'] = h['hooked'].get('err'); R['fights'] = len(F); R['wars'] = len({f['wid'] for f in F if f.get('wid') is not None})
    wd = ws = ld_ = ls = fl = 0
    for f in F:
        s = f['loserSide']
        if not s: continue
        w = 'A' if s == 'B' else 'B'
        ws += f['start'][w]; wd += f['dead'][w]; ls += f['start'][s]; ld_ += f['dead'][s]; fl += f['fledN']
    R.update(winDead=pct(wd, ws), loseDead=pct(ld_, ls), loseFled=pct(fl, ls), winDeadN=wd, loseDeadN=ld_, fledN=fl, startL=ls)
    # 한 전쟁당(싸움당) 평균 사람
    n = max(1, len(F)); R['perFightWin'] = round(wd / n, 1); R['perFightLose'] = round(ld_ / n, 1)
    # 달아난 몸 행선지
    by = {}; days = []; home0 = 0; sideBy = {'A': {}, 'B': {}}
    for r in h['fled']:
        k = r['res']['k'] if r.get('res') else '판 끝까지 길 위'
        if r.get('res') and r['res'].get('atSettleHome'): k = '제 마을에 닿음(정산 때 이미 집 · 방어 편)'; home0 += 1
        by[k] = by.get(k, 0) + 1; sideBy[r['side']][k] = sideBy[r['side']].get(k, 0) + 1
        if r.get('res') and r['res']['k'] == '제 마을에 닿음' and not r['res'].get('atSettleHome'): days.append(r['res']['days'])
    R.update(fledBy=by, fledSide=sideBy, homeDays=med(days), homeDaysMax=max(days) if days else None, jumps=h.get('jumps'), maxJump=h.get('maxJump'), routN=sum(1 for r in h['fled'] if r.get('routing')))
    # 진 마을 인구: 전투 날 · +60 · +120 · 날 끝
    names = j.get('names') or []; vmax = {}
    for m, v, days_, nend in [(r[0], r[1], r[2], r[3]) for r in j['vm']]:
        if v not in vmax or m >= vmax[v][0]: vmax[v] = (m, nend)
    pops = {}
    for q in h['pops']: pops.setdefault(q['fight'], {})[q['k']] = q.get('n')
    fin = []; tab = {'0': [], '+60': [], '+120': [], 'end': []}
    for f in F:
        if not f.get('loser'): continue
        p = pops.get(f['id'], {})
        for k in ('0', '+60', '+120'): tab[k].append(p.get(k))
        try: tab['end'].append(vmax[names.index(f['loser'])][1])
        except Exception: tab['end'].append(None)
    R['pop'] = {k: med(v) for k, v in tab.items()}; R['popN'] = {k: sum(1 for x in v if x is not None) for k, v in tab.items()}
    R['terrSat'] = len(h.get('terrSat') or []); R['terrLog'] = h.get('warLogTerr'); R['land'] = h.get('landTransfer')
    return R
tags = [(t, '?', '?') for t in TAGS.split(',')] if TAGS else [(f'W_{a}_{sd}', sd, an) for sd in SEEDS for a, an in ARMS]
out = ['# T1622 할 일 2 — 전쟁 600일(전쟁 기준선 조건 · 벽시계 — 판마다 갈린다) · 끔 → 권고', '', '| 시드 | 팔 | 날 | 선포 | 싸움(정산) | 전쟁(싸움 있었던) | 공격 승 · 방어 승 | 이긴 편 죽음 % | 진 편 죽음 % | 진 편 살아 달아남 % | 싸움당 죽음(이긴 · 진) | 경계양보(econ _terrSat 변화 · 로그 줄) | 땅 넘어감 |', '|---|---|---|---|---|---|---|---|---|---|---|---|---|']
rows = {}
for tag, sd, an in tags:
    r = row(tag)
    if not r: out.append(f'| {sd} | {an} | (판 없음: {tag}) |'); continue
    rows[tag] = r
    out.append(f"| {sd} | {an} | {r['day']} | {r['decl']} | {r.get('fights', r['battle'])} | {r.get('wars')} | {r['atkWin']} · {r['defWin']} | {r.get('winDead')} | {r.get('loseDead')} | {r.get('loseFled')} | {r.get('perFightWin')} · {r.get('perFightLose')} | {r.get('terrSat')} · {r.get('terrLog')} | {r.get('land')} |")
out += ['', '### 달아난 사람(진 편 살아 있던 몸)은 어디로 갔나', '', '| 시드 | 팔 | 몸 수 | 그중 궤주 중 | 행선지(몸 수) | 걸어 닿은 날(가운데 · 최대) | 순간이동 후보(하루 옮김 > TELE) · 하루 최대 옮김(셀) |', '|---|---|---|---|---|---|---|']
for tag, sd, an in tags:
    r = rows.get(tag)
    if not r or 'fledBy' not in r: continue
    out.append(f"| {sd} | {an} | {sum(r['fledBy'].values())} | {r['routN']} | " + ' · '.join(f'{k} {v}' for k, v in sorted(r['fledBy'].items(), key=lambda x: -x[1])) + f" | {r['homeDays']} · {r['homeDaysMax']} | {r['jumps']} · {r['maxJump']} |")
out += ['', '### 진 마을 인구(진 편 마을 · 가운데 값 — 한 해 뒤는 600일 판에서 못 잡혀 전투 날 · +60 · +120 · 날 끝으로 갈음)', '', '| 시드 | 팔 | 전투 날 | +60일 | +120일 | 날 끝 | 표본(전투 날 · +60 · +120 · 끝) |', '|---|---|---|---|---|---|---|']
for tag, sd, an in tags:
    r = rows.get(tag)
    if not r or 'pop' not in r: continue
    p, n = r['pop'], r['popN']; out.append(f"| {sd} | {an} | {p['0']} | {p['+60']} | {p['+120']} | {p['end']} | {n['0']} · {n['+60']} · {n['+120']} · {n['end']} |")
out += ['', '땅 넘어감: war-core · war-live 에 땅(셀) 이전 처리가 없다 → "처리 없음". 경계양보(`_terrSat`)는 영토 명분 공격 승일 때만 서는 2년 표지(별개 수).', '', '### 시드 · 팔별 사상 합(원자료)', '']
for tag, sd, an in tags:
    r = rows.get(tag)
    if r and 'winDeadN' in r: out.append(f"* 시드 {sd} {an}: 이긴 편 죽음 {r['winDeadN']} · 진 편 시작 {r['startL']} 중 죽음 {r['loseDeadN']} · 살아 있던 {r['fledN']} · 훅 오류 {r['hookErr']}")
open(os.path.join(D, '표_전쟁.md'), 'w', encoding='utf-8').write('\n'.join(out) + '\n'); print('\n'.join(out))

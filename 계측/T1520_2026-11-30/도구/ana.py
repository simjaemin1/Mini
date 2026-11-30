#!/usr/bin/env python3
# T1520 판 표 — 판/<TAG>/probe.json(계측기 `scripts/t1520-flow-probe.js`) → 판/표.json · 판/표.md
#   쓰는 법: python3 ana.py [판 폴더 = ../판]
#   표: ① 땅 원한 선까지 날(덧붙임 넷 — NAT · ND · 크기 × 마을) ② 3×3 집터 60날(ALL3) · 기름진 땅 ↔ 돌밭 ③ 토벌(SEED — 횟수 · 몸 · 푼 칸 · 다 풀린 날 · 마을 힘 · 거리 · 상대)
#       ④ 마을에 준 값(토벌 품 · 먹을 것 · 짝 Δ 인구 SEED − NAT) ⑤ 길 막기(BLOCK — 종류별 품 · 원한 · 선까지 번 · µs) ⑥ 값 표(덧붙임 하나 · 둘 · 셋 4 · 다섯)
import json, os, sys, math, statistics as stt
D = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '판')
TH, DK, VD_OLD, VD_NEW, BLOCK_OLD = 0.45, 0.995, 100, 300, 0.072
SEEDS = [1020, 7, 42]
def load(tag):
    f = os.path.join(D, tag, 'probe.json')
    if not os.path.exists(f): return None
    try: return json.load(open(f))
    except Exception as e: return None
def med(a): return stt.median(a) if a else None
def q(a, p):
    if not a: return None
    s = sorted(a); i = (len(s) - 1) * p; lo = int(math.floor(i)); hi = int(math.ceil(i))
    return s[lo] + (s[hi] - s[lo]) * (i - lo)
def fx(v, n=3):
    if v is None: return '—'
    if isinstance(v, float) and (abs(v) >= 1e4 or (abs(v) < 1e-3 and v != 0)): return f'{v:.{max(1, n - 1)}e}'
    return f'{v:.{n}f}' if isinstance(v, float) else str(v)
OUT = {}; MD = []
def H(t): MD.append(''); MD.append('## ' + t); MD.append('')
def row(*c): MD.append('| ' + ' | '.join(str(x) for x in c) + ' |')
def okp(r): return [p for p in r['placed'] if not p.get('fail')]
def series(r, i, col):   # 날 → 값(그 사유지)
    return [(dd['d'], dd['t'][i][col]) for dd in r['days'] if i < len(dd['t'])]

# ── ① 땅 원한 선까지 날(NAT · ND) ─────────────────────────────────────────────────────
H('① 땅 원한 — 선(0.45)까지 날 · 처음 막힌 날(권함) · 가장 큰 값 (NAT = 잊음 그대로 · ND = 판정 팔: 안 잊음)')
row('판', '시드', '마을(무리)', '인구', '크기', '자리', '상대', '비옥', '처음 막힘(놓은 뒤 날)', '선(놓은 뒤 날)', '가장 큰 값', '끝 값', '막힌 날 수', '막힌 날 하루 몫 가운데', '하루 몫 가장 큼')
row(*(['---'] * 15))
land = []
for arm in ['NAT', 'ND']:
    for s in SEEDS:
        r = load(f'{arm}_{s}')
        if not r: continue
        ok = okp(r); d0 = r['cfg']['d0']
        for i, p in enumerate(ok):
            ss = series(r, i, 0); ins = [x for _, x in series(r, i, 1)]; nin = [x for _, x in series(r, i, 2)]
            h = (r.get('hits') or [{}] * len(ok))[i] if r.get('hits') else (r['last']['hits'][i] if r.get('last') else {})
            blk = h.get('blk'); off = h.get('off') if h.get('off') is not None else blk; line = h.get('line')   # 권함 날 = 처음 막힌 날(고친 뒤 하네스 ②f — 고치기 전 판은 그 칸이 비어 처음 막힌 날로)
            vmax = max([v for _, v in ss], default=0); vend = ss[-1][1] if ss else 0
            dayIn = [x for x in ins if x > 0]
            rec = dict(arm=arm, seed=s, cls=p['cls'], v=p['vname'], pop=p['pop0'], size=p['size'], mode=p['mode'], side=p['side'], opp=p['opp'], fert=p.get('fert'), dist=p.get('dist'),
                       off=(off - d0) if off is not None else None, blk=(blk - d0) if blk is not None else None, line=(line - d0) if line is not None else None,
                       vmax=vmax, vend=vend, ndays=len(dayIn), inMed=med(dayIn), inMax=max(dayIn) if dayIn else None, cellsMax=max(nin) if nin else 0, lastDay=ss[-1][0] if ss else None)
            land.append(rec)
            row(arm, s, f"{p['vname']}({p['cls']})", p['pop0'], f"{p['size']}×{p['size']}", f"{p['mode']}·{p['side']}", p['opp'], fx(p.get('fert'), 2),
                fx(rec['off']), fx(rec['line']), fx(vmax, 3), fx(vend, 3), rec['ndays'], fx(rec['inMed'], 4), fx(rec['inMax'], 4))
OUT['land'] = land
#   크기 × 마을 — 큰 마을(L) · 작은 마을(S) 곁(붙음 · 자랄 쪽) 선까지 날
H('①-가. 크기 × 마을 — 선까지 날(붙음 · 자랄 쪽 · 세 시드) — NAT(잊음) / ND(안 잊음)')
row('크기', '마을', 'NAT 선에 닿은 것', 'NAT 날(가운데 · 범위)', 'NAT 가장 큰 값(가운데)', 'ND 선에 닿은 것', 'ND 날(가운데 · 범위)', 'ND 가장 큰 값(가운데)')
row(*(['---'] * 8))
sizeTab = {}
for S in [3, 6, 12]:
    for cls in ['L', 'M', 'S']:
        cell = {}
        for arm in ['NAT', 'ND']:
            a = [x for x in land if x['arm'] == arm and x['size'] == S and x['cls'] == cls and x['mode'] == 'touch' and x['side'] == 'grow']
            hit = [x['line'] for x in a if x['line'] is not None]
            cell[arm] = dict(n=len(a), hit=len(hit), med=med(hit), lo=min(hit) if hit else None, hi=max(hit) if hit else None, vmax=med([x['vmax'] for x in a]))
        sizeTab[f'{S}{cls}'] = cell
        if cell['NAT']['n'] or cell['ND']['n']:
            row(f'{S}×{S}', cls, f"{cell['NAT']['hit']}/{cell['NAT']['n']}", f"{fx(cell['NAT']['med'])} · {fx(cell['NAT']['lo'])} ~ {fx(cell['NAT']['hi'])}", fx(cell['NAT']['vmax'], 3),
                f"{cell['ND']['hit']}/{cell['ND']['n']}", f"{fx(cell['ND']['med'])} · {fx(cell['ND']['lo'])} ~ {fx(cell['ND']['hi'])}", fx(cell['ND']['vmax'], 3))
OUT['sizeTab'] = sizeTab

# ── ② 3×3 집터 — 마을마다(ALL3) ────────────────────────────────────────────────────────
H('② 3×3 집터를 마을마다 붙여 놓으면(자랄 쪽 · 날 200) — 60날(현실 하루) 안에 선에 닿는 마을 · 권함이 먼저인가 · 기름진 땅 ↔ 돌밭')
row('시드', '놓은 마을', '막힌 마을', '60날 안 선', '100날 안 선', '권함이 선보다 먼저(선에 닿은 것 가운데)', '가장 큰 값 가운데 · 가장 큼', '기름진 쪽(비옥 위 ½) 가장 큰 값 가운데', '돌밭 쪽(아래 ½)')
row(*(['---'] * 9))
all3 = {}
for s in SEEDS:
    r = load(f'ALL3_{s}')
    if not r: continue
    ok = okp(r); d0 = r['cfg']['d0']
    hits = r.get('hits') or (r['last']['hits'] if r.get('last') else [{}] * len(ok))
    rows = []
    for i, p in enumerate(ok):
        ss = series(r, i, 0); h = hits[i] if i < len(hits) else {}
        vmax = max([v for _, v in ss], default=0)
        _off = h.get('off') if h.get('off') is not None else h.get('blk')
        rows.append(dict(v=p['vname'], pop=p['pop0'], fert=p.get('fert'), off=(_off - d0) if _off is not None else None, line=(h.get('line') - d0) if h.get('line') is not None else None, vmax=vmax,
                         v60=max([v for d, v in ss if d - d0 <= 60], default=0)))
    fs = sorted(x['fert'] for x in rows if x['fert'] is not None); fm = med(fs)
    rich = [x['vmax'] for x in rows if x['fert'] is not None and x['fert'] > fm]; poor = [x['vmax'] for x in rows if x['fert'] is not None and x['fert'] <= fm]
    l60 = [x for x in rows if x['line'] is not None and x['line'] <= 60]; l100 = [x for x in rows if x['line'] is not None and x['line'] <= 100]
    first = [x for x in rows if x['line'] is not None]; offFirst = [x for x in first if x['off'] is not None and x['off'] <= x['line']]
    blk = [x for x in rows if x['off'] is not None]
    all3[s] = dict(n=len(rows), blk=len(blk), l60=len(l60), l100=len(l100), lineN=len(first), offFirst=len(offFirst), vmaxMed=med([x['vmax'] for x in rows]), vmaxMax=max([x['vmax'] for x in rows], default=0),
                   rich=med(rich), poor=med(poor), rows=rows)
    row(s, len(rows), len(blk), f'{len(l60)}/{len(rows)}', f'{len(l100)}/{len(rows)}', f'{len(offFirst)}/{len(first)}', f"{fx(all3[s]['vmaxMed'], 4)} · {fx(all3[s]['vmaxMax'], 4)}", fx(med(rich), 4), fx(med(poor), 4))
OUT['all3'] = all3

# ── ③ 토벌(SEED — 처음 막힌 날 땅 원한을 0.6 으로 놓은 판: 선을 넘은 뒤 흐름) ───────────────────────
H('③ 토벌 — 선을 넘은 뒤(처음 막힌 날 땅 원한 0.6 · 판 꾸밈) · 횟수 · 간 몸 · 푼 칸 · 다 풀린 날')
row('시드', '사유지(마을 · 크기 · 상대)', '인구', '거리(칸)', '꾸민 날', '토벌 수', '몸(셈 n*)', '할 일 W(몸-날)', '걸음 w(사람-날)', '한 번 치 T', '가져간 먹을 것', '한 일', '푼 칸 / 사유지', '다 풀린 날(꾸민 뒤)', '갈라짐', '못 감(까닭)')
row(*(['---'] * 16))
raids = []; claims = []
for s in SEEDS:
    r = load(f'SEED_{s}')
    if not r: continue
    ok = okp(r); hits = r.get('hits') or []
    jobs = [j for j in r.get('jobs', []) if j.get('t1520')]
    for i, p in enumerate(ok):
        h = hits[i] if i < len(hits) else {}
        js = [j for j in jobs if str(j['pid']) == p['pid']]
        sd = p.get('seeded')
        free = h.get('free')
        xs = [dd['t'][i] for dd in r['days'] if i < len(dd['t'])]
        pis = [t[11] for t in xs if t[11] is not None]; mbs = [t[8] for t in xs if t[8] is not None]; nms = [t[18] for t in xs if t[18] is not None]
        why = ''; whyK = None
        if sd is None: why = '막힌 날 없음(꾸밈 0)'; whyK = 'noblk'
        elif not js:
            if pis and max(pis) >= 1: why, whyK = '주인이 곁(π = 1) — 한계편익 < 0(못 막는 사람)', 'present'
            elif nms and max(nms) == 0: why, whyK = f'나설 몸 0 — 전사 · 사냥꾼이 없거나 다 나가 있음({len(nms)}날 · 한계편익 {fx(min(mbs), 1)} ~ {fx(max(mbs), 1)})', 'nobody'
            else: why, whyK = ('한계편익 ' + fx(max(mbs), 2) if mbs else '셈 0'), 'mb'
        c = dict(seed=s, pid=p['pid'], v=p['vname'], cls=p['cls'], pop=p['pop0'], size=p['size'], n=p['n'], opp=p['opp'], dist=p.get('dist'), mode=p['mode'], side=p['side'], seeded=sd, free=free, raids=len(js), why=why, whyK=whyK)
        claims.append(c)
        for j in js:
            R = j['t1520']
            raids.append(dict(seed=s, pid=p['pid'], v=p['vname'], cls=p['cls'], pop=p['pop0'], size=p['size'], opp=p['opp'], dist=p.get('dist'), mode=p['mode'], side=p['side'], go=j['goDay'], arrive=j.get('arriveDay'), home=j.get('homeDay'),
                              bodies=j['pids'], nCalc=R.get('nCalc'), W=R.get('W'), w=R.get('w'), T=R.get('T'), food=R.get('food') if R.get('food') else (R.get('eaten', 0) + R.get('back', 0)),
                              work=R.get('work'), freed=R.get('freed'), left=R.get('left'), eaten=R.get('eaten'), back=R.get('back'), razed=j.get('razed'), unclaimed=j.get('unclaimed'), split=j.get('split'), st=j['st'], landPaid=R.get('landPaid')))
        J0 = js[0]['t1520'] if js else {}
        row(s, f"{p['vname']}({p['cls']}) · {p['size']}×{p['size']} · {p['opp']}", p['pop0'], fx(p.get('dist'), 1), sd if sd is not None else '—', len(js),
            ' · '.join(f"{j['pids']}({fx(j['t1520'].get('nCalc'), 2)})" for j in js) or '—', fx(J0.get('W'), 3), fx(J0.get('w'), 4), fx(J0.get('T'), 3),
            ' · '.join(fx(j['t1520'].get('eaten', 0) + j['t1520'].get('back', 0), 2) for j in js) or '—', ' · '.join(fx(j['t1520'].get('work'), 3) for j in js) or '—',
            ' · '.join(f"{j.get('unclaimed')}/{p['n']}" for j in js) or '—', (free - sd) if (free is not None and sd is not None) else '—', sum(1 for j in js if j.get('split')), why or '')
OUT['raids'] = raids; OUT['claims'] = claims
#   모음
H('③-가. 토벌 모음(세 시드)')
nr = len(raids); bodies = [x['bodies'] for x in raids]; freed = [x['unclaimed'] for x in raids if x['unclaimed'] is not None]
freeDays = [c['free'] - c['seeded'] for c in claims if c['free'] is not None and c['seeded'] is not None]
noStop = [c for c in claims if c['seeded'] is not None and c['raids'] == 0]
row('토벌 수', '간 몸 가운데(최대)', '몸 분포', '한 번에 푼 칸 가운데(최대)', '다 풀린 날 가운데(범위)', '갈라진 판', '명분 서고 0 번(못 막는 사람 · 나설 몸 0)', '사유지당 토벌 가운데')
row(*(['---'] * 8))
bd = {}
for b in bodies: bd[b] = bd.get(b, 0) + 1
row(nr, f"{fx(med(bodies))}({max(bodies) if bodies else '—'})", ' · '.join(f'{k}몸 {v}' for k, v in sorted(bd.items())), f"{fx(med(freed))}({max(freed) if freed else '—'})",
    f"{fx(med(freeDays))}({min(freeDays) if freeDays else '—'} ~ {max(freeDays) if freeDays else '—'})", sum(1 for x in raids if x['split']), f"{len(noStop)}/{len([c for c in claims if c['seeded'] is not None])}({sum(1 for c in noStop if c['whyK'] == 'present')} · {sum(1 for c in noStop if c['whyK'] == 'nobody')})",
    fx(med([c['raids'] for c in claims if c['seeded'] is not None])))
OUT['raidSum'] = dict(n=nr, bodiesMed=med(bodies), bodiesMax=max(bodies) if bodies else None, bodiesDist=bd, freedMed=med(freed), freedMax=max(freed) if freed else None, freeDaysMed=med(freeDays),
                      freeDaysLo=min(freeDays) if freeDays else None, freeDaysHi=max(freeDays) if freeDays else None, split=sum(1 for x in raids if x['split']), noStop=len(noStop),
                      present=sum(1 for c in noStop if c['whyK'] == 'present'), nobody=sum(1 for c in noStop if c['whyK'] == 'nobody'),
                      seeded=len([c for c in claims if c['seeded'] is not None]))
#   마을 힘 · 거리 · 상대 따라
H('③-나. 마을 힘 · 거리 · 상대에 따라(세 시드 · 토벌 한 번 가운데)')
row('갈래', '값', '사유지', '토벌', '몸 가운데', '할 일 W 가운데', '걸음 w 가운데', '한 번 치 T 가운데', '먹을 것 가운데', '다 풀린 날 가운데')
row(*(['---'] * 10))
def grp(name, key):
    out = []
    for k in sorted(set(key(c) for c in claims)):
        cs = [c for c in claims if key(c) == k and c['seeded'] is not None]; rs = [x for x in raids if key(x) == k]
        fd = [c['free'] - c['seeded'] for c in cs if c['free'] is not None]
        row(name, k, len(cs), len(rs), fx(med([x['bodies'] for x in rs])), fx(med([x['W'] for x in rs if x['W'] is not None]), 3), fx(med([x['w'] for x in rs if x['w'] is not None]), 4),
            fx(med([x['T'] for x in rs if x['T'] is not None]), 3), fx(med([x['food'] for x in rs if x['food'] is not None]), 3), fx(med(fd)))
        out.append(dict(k=k, n=len(cs), raids=len(rs)))
    return out
OUT['byCls'] = grp('마을 힘(무리)', lambda c: c['cls'])
OUT['bySize'] = grp('사유지 크기', lambda c: c['size'])
OUT['byOpp'] = grp('상대(벽 · 곁에 있음)', lambda c: c['opp'])
OUT['byDist'] = grp('거리(붙음 · 떨어짐)', lambda c: c['mode'])

# ── ④ 마을에 준 값 ──────────────────────────────────────────────────────────────────────
H('④ 토벌이 마을에 준 값 — 든 일손 · 먹을 것(그 마을 인구 · 곳간에 견줌) · 짝 Δ 인구(SEED − NAT · 같은 시드 · 같은 날 400)')
row('시드', '토벌', '든 몸-날 합(걸음 + 한 일)', '그 마을 인구 × 날 대비', '먹은 먹을 것 합', '곳간에 견줌(떠난 날 곳간)', '사유지 마을 인구 Δ 합(SEED − NAT)', '세계 인구 Δ(SEED − NAT)')
row(*(['---'] * 8))
gift = {}
for s in SEEDS:
    rS, rN = load(f'SEED_{s}'), load(f'NAT_{s}')
    if not rS: continue
    rs = [x for x in raids if x['seed'] == s]
    bdays = sum((2 * (x['bodies'] or 0) * (x['w'] or 0) + (x['work'] or 0)) for x in rs)
    eaten = sum((x['eaten'] or 0) for x in rs)
    okS = okp(rS)
    popDays = 0; foodAt = []
    for x in rs:
        i = next((k for k, p in enumerate(okS) if p['pid'] == x['pid']), None)
        if i is None: continue
        dd = next((dd for dd in rS['days'] if dd['d'] == x['go']), None)
        if dd and i < len(dd['t']): foodAt.append(dd['t'][i][14]); popDays += dd['t'][i][13]
    dPop = None; dWorld = None
    if rN:
        okN = okp(rN)
        def popAt(r, ok, d):
            out = {}
            for dd in r['days']:
                if dd['d'] == d:
                    for i, p in enumerate(ok):
                        if i < len(dd['t']): out[p['vname']] = dd['t'][i][13]
            return out
        dl = min(rS['days'][-1]['d'], rN['days'][-1]['d']) if rS['days'] and rN['days'] else None
        if dl:
            a, b = popAt(rS, okS, dl), popAt(rN, okN, dl)
            ks = [k for k in a if k in b]
            dPop = sum(a[k] - b[k] for k in ks)
    def wpop(tag, seed, d):
        f = os.path.join(D, tag, f'run-{tag}-{seed}.json')
        try: R = json.load(open(f)); row_ = next((x for x in R['rows'] if x[0] == d), None); return sum(row_[1]) if row_ else None
        except Exception: return None
    wS, wN = wpop(f'SEED_{s}', s, 400), wpop(f'NAT_{s}', s, 400)
    dWorld = (wS - wN) if (wS is not None and wN is not None) else None
    gift[s] = dict(raids=len(rs), bodyDays=bdays, eaten=eaten, dPop=dPop, foodAt=foodAt, popDaysAtGo=popDays, worldS=wS, worldN=wN, dWorld=dWorld)
    row(s, len(rs), fx(bdays, 3), fx(bdays / max(1, popDays), 5) if popDays else '—', fx(eaten, 3), fx(eaten / max(1e-9, sum(foodAt)), 5) if foodAt else '—', fx(dPop) if dPop is not None else '—',
        f"{fx(dWorld)}({fx(wS)} − {fx(wN)})" if dWorld is not None else '—')
OUT['gift'] = gift

# ── ⑤ 길 막기(BLOCK — T1440 봇 판 · T1423 치움 · T1447 · T1520 켬) ───────────────────────────
H('⑤ 길 막기 한 번의 원한 — 종류별(치운 일 clear · 캐러밴이 부숨 break · 돌아간 걸음 detour) · 0.072 ↔ ○')
row('시드', '종류', '번', '품 ℓ 가운데(사람-날)', 'ℓ 가장 큼', '원한 가운데', '원한 가장 큼', '선까지 번(가운데 값으로)', '사유지 위 몫')
row(*(['---'] * 9))
blocks = {}
for s in SEEDS:
    r = load(f'BLOCK_{s}')
    if not r: continue
    B = r.get('blocks', [])
    for kind in ['clear', 'break', 'detour']:
        a = [b for b in B if b[3] == kind]
        if not a: row(s, kind, 0, '—', '—', '—', '—', '—', '—'); continue
        ell = [b[5] for b in a]; g = [b[6] for b in a]
        blocks[f'{s}_{kind}'] = dict(n=len(a), ellMed=med(ell), ellMax=max(ell), gMed=med(g), gMax=max(g), on=sum(b[4] for b in a))
        row(s, kind, len(a), fx(med(ell), 3), fx(max(ell), 3), fx(med(g), 3), fx(max(g), 3), fx(math.ceil(TH / med(g)) if med(g) else None), f"{sum(b[4] for b in a)}/{len(a)}")
    #   돌아간 걸음만 — 주인 · 마을마다 하루 합(가장 큰 날) · 선까지 날(그 빠르기가 이어지면 — 잊음 그대로면 정상 상태 = 하루 몫 ÷ 0.005)
    det = {}
    for b in B:
        if b[3] != 'detour': continue
        k = (b[1], b[2]); det.setdefault(k, {}); det[k][b[0]] = det[k].get(b[0], 0) + b[6]
    best = 0; bestK = None
    for k, dd in det.items():
        m = max(dd.values())
        if m > best: best, bestK = m, k
    blocks[f'{s}_detDay'] = dict(pairs=len(det), maxDay=best, steady=best / (1 - DK) if best else 0)
    us = (r.get('stat') or {}).get('us') or {}; zu = (r.get('zone') or {}).get('us') or {}
    blocks[f'{s}_us'] = dict(v={k: dict(n=v['n'], mean=v['us'] / max(1, v['n']), mx=v['mx']) for k, v in us.items()}, z={k: dict(n=v['n'], mean=v['us'] / max(1, v['n']), mx=v['mx']) for k, v in zu.items()})
OUT['blocks'] = blocks
H('⑤-가. 돌아가게만 한 것 — 그 하루 몫으로 선에 닿나 · 품 재는 값(µs)')
row('시드', '쌍(주인 · 마을)', '하루 몫 가장 큼', '잊음 그대로 정상 상태(하루 몫 ÷ 0.005)', '선에 닿는 날', '품 재는 값 µs(자리: 번 · 한 번 평균 · 가장 큼)')
row(*(['---'] * 6))
for s in SEEDS:
    k = f'{s}_detDay'
    if k not in blocks: continue
    b = blocks[k]; u = blocks.get(f'{s}_us', {})
    uu = '; '.join(f"{n}: {v['n']} · {v['mean']:.1f} · {v['mx']}" for n, v in list(u.get('v', {}).items()) + [('존 ' + a, b2) for a, b2 in u.get('z', {}).items()])
    row(s, b['pairs'], fx(b['maxDay'], 3), fx(b['steady'], 3), '닿지 않음(정상 상태 < 0.45)' if b['steady'] < TH else '닿음', uu or '—')

# ── ⑥ 값 표(NAT_1020 값 날) ─────────────────────────────────────────────────────────────
r = load('NAT_1020')
if r and r.get('values'):
    OUT['values'] = []
    for V in r['values']:
        rows = sorted(V['rows'], key=lambda x: -x['pop'])
        OUT['values'].append(dict(d=V['d'], rows=rows, curves=V['curves'], D=V['D'], sp=V['sp']))
    H('⑥ 덧붙임 하나 — 마을 크기 셋 × 해코지 다섯: 한 번의 원한 · 선까지 몇 번 · 선을 넘은 뒤 다시 내려가는 날(앞 = T1447 · VD 100 · 자리 무관 / 뒤 = T1520 · VD 300 · 걸음 뺌 · 품 더함)')
    row('날', '마을(인구)', '해코지', '값 앞', '원한 앞', '선까지 앞', '내려가는 날 앞', '값 뒤', '원한 뒤', '선까지 뒤', '내려가는 날 뒤')
    row(*(['---'] * 11))
    t1 = []
    for V in r['values']:
        if V['d'] not in (200, 400): continue
        rows = sorted([x for x in V['rows'] if x['pop'] >= 10], key=lambda x: -x['pop'])   # 살아 있는 마을(인구 10 넘게)
        picks = [('큰', rows[0]), ('가운데', rows[len(rows) // 2]), ('작은', rows[-1])]
        for tag, x in picks:
            pf = x['pf']; uo, un = VD_OLD * pf, VD_NEW * pf
            items = [('나무 한 그루(가장자리 · 통나무 5)', x['pts']['m']['val0'] if x.get('pts') else None, x['pts']['m']['val'] if x.get('pts') else None),
                     ('밀 한 칸(7)', x['crop'], x['crop']), ('상자 하나 부숨', x['chest']['M'], x['chest']['val']), ('벽 하나 부숨', x['wall']['M'], x['wall']['val'])]
            for nm, a, b in items:
                if a is None: continue
                go, gn = a / uo, b / un
                no, nn = math.ceil(TH / go - 1e-12), math.ceil(TH / gn - 1e-12)
                bo = math.ceil(math.log(TH / (no * go)) / math.log(DK)) if no * go > TH else 1
                bn = math.ceil(math.log(TH / (nn * gn)) / math.log(DK)) if nn * gn > TH else 1
                row(V['d'], f"{tag} {x['name']}({x['pop']})", nm, fx(a, 2), fx(go, 4), no, bo, fx(b, 2), fx(gn, 4), nn, bn)
                t1.append(dict(d=V['d'], tag=tag, v=x['name'], pop=x['pop'], item=nm, a=a, go=go, no=no, bo=bo, b=b, gn=gn, nn=nn, bn=bn))
            row(V['d'], f"{tag} {x['name']}({x['pop']})", '길 막기 한 번', '—', BLOCK_OLD, math.ceil(TH / BLOCK_OLD), math.ceil(math.log(TH / (math.ceil(TH / BLOCK_OLD) * BLOCK_OLD)) / math.log(DK)), '품 ÷ 300', '⑤ 표', '⑤ 표', '—')
    OUT['t1'] = t1
    H('⑥-가. 덧붙임 둘 — 마을 넷: 걸음(가로) × 나무 한 그루 원한(세로) · 값이 0 이 되는 걸음 · 영토 경계(남는 계단)')
    row('날', '마을', '인구', '통나무 값', '식량 값(사람-날)', '원한 1 의 값', '0 이 되는 걸음(칸)', '경계까지 걸음(칸)', '가운데 원한', '경계 바로 안 원한', '경계 밖', '계단(경계 바로 안 ÷ 가운데)')
    row(*(['---'] * 12))
    for V in r['values']:
        for c in V['curves']:
            pin = [p for p in c['pts'] if p[3] == 1]
            if not pin: continue
            c0 = pin[0]; ce = pin[-1]
            row(V['d'], f"{c['tag']} {c['name']}", c['pop'], fx(c['pw'], 3), fx(c['pf'], 3), fx(c['U'], 1), fx(c['L0'] / 32, 0), fx(ce[4] / 32, 1), fx(c0[5] / c['U'], 5), fx(ce[5] / c['U'], 5), 0, fx(ce[5] / c0[5], 4))
    H('⑥-나. 덧붙임 셋 4 · 다섯 — 건물 값 = (재료 + 다시 짓는 품) × 남은 몫(새것) · 칸 하나의 하루 값')
    row('날', '마을(인구)', '상자 재료 · 품', '벽 재료 · 품', '울 재료 · 품', '움집 재료 · 품(사람-날) → 값', '칸 하나 하루 값 m(식량-날)', 'm × 앞날 365')
    row(*(['---'] * 8))
    for V in r['values']:
        if V['d'] not in (200, 400): continue
        rows = sorted([x for x in V['rows'] if x['pop'] >= 10], key=lambda x: -x['pop'])
        for tag, x in [('큰', rows[0]), ('가운데', rows[len(rows) // 2]), ('작은', rows[-1])]:
            row(V['d'], f"{tag} {x['name']}({x['pop']})", f"{fx(x['chest']['M'], 2)} · {fx(x['chest']['B'], 1)}", f"{fx(x['wall']['M'], 2)} · {fx(x['wall']['B'], 1)}", f"{fx(x['fence']['M'], 2)} · {fx(x['fence']['B'], 1)}",
                f"{fx(x['hut']['M'], 1)} · {fx(x['hut']['B'], 1)} → {fx(x['hut']['val'], 1)}", fx(x['m'], 4), fx(x['mH'], 2))
json.dump(OUT, open(os.path.join(D, '표.json'), 'w'), ensure_ascii=False, indent=1, default=str)
open(os.path.join(D, '표.md'), 'w').write('# T1520 판 표(`도구/ana.py` — 판/<TAG>/probe.json 에서)\n' + '\n'.join(MD) + '\n')
print('ok', os.path.join(D, '표.md'), len(MD))

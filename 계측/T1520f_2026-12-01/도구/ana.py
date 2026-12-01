#!/usr/bin/env python3
# T1520 덧붙임 여섯 판 표 — 판/<TAG>/probe.json(계측기 `scripts/t1520-flow-probe.js`) + 앞 판 표(`계측/T1520_2026-11-30/판/표.json` — 사유지마다 앞 까닭) → 판/표.json · 판/표.md
#   쓰는 법: python3 ana.py [판 폴더 = ../판] [앞 표 = ../../T1520_2026-11-30/판/표.json]
#   표: ① 사유지마다 앞(T1520 — 전사 · 사냥꾼만) ↔ 뒤(누구나) — 토벌 · 다 풀린 날 ② 안 풀리던 15 → ○ · 주인이 곁 넷(회부 5 그대로)
#       ③ 간 몸 직업(전사 · 사냥꾼 · 그 밖 %) · 몸값 · 그 마을 그날 일손 ④ 굶는 마을 — 떠난 날 곳간 날치 · κ · 명분이 선 날 곳간 날치에 따른 x(부호)
import json, os, sys, math, statistics as stt
HERE = os.path.dirname(os.path.abspath(__file__))
D = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, '..', '판')
PREV = sys.argv[2] if len(sys.argv) > 2 else os.path.join(HERE, '..', '..', 'T1520_2026-11-30', '판', '표.json')
SEEDS = [1020, 7, 42]
TH = 0.45
def load(tag):
    f = os.path.join(D, tag, 'probe.json')
    if not os.path.exists(f): return None
    try: return json.load(open(f))
    except Exception: return None
def med(a): return stt.median(a) if a else None
def fx(v, n=3):
    if v is None: return '—'
    if isinstance(v, float) and (abs(v) >= 1e4 or (abs(v) < 1e-3 and v != 0)): return f'{v:.{max(1, n - 1)}e}'
    return f'{v:.{n}f}' if isinstance(v, float) else str(v)
OUT = {}; MD = []
def H(t): MD.append(''); MD.append('## ' + t); MD.append('')
def row(*c): MD.append('| ' + ' | '.join(str(x) for x in c) + ' |')
prev = json.load(open(PREV)) if os.path.exists(PREV) else {'claims': [], 'raids': []}
pk = {(c['seed'], c['pid']): c for c in prev.get('claims', [])}
# ── ① 사유지마다 ──────────────────────────────────────────────────────────────────
H('① 사유지마다 — 앞(T1520 · 나설 몸 = 집에 있는 전사 · 사냥꾼) ↔ 뒤(덧붙임 여섯 · 누구나 · 값이 작은 몸부터) · 처음 막힌 날 땅 원한 0.6(판 꾸밈 그대로)')
row('시드', '사유지(마을 · 무리 · 크기 · 상대)', '인구', '꾸민 날', '앞: 토벌 · 다 풀린 날(꾸민 뒤) · 까닭', '뒤: 토벌 · 간 몸 직업 · 다 풀린 날(꾸민 뒤)', '뒤: 못 감 까닭')
row(*(['---'] * 7))
claims = []; raids = []
for s in SEEDS:
    r = load(f'SEED_{s}')
    if not r: continue
    ok = [p for p in r['placed'] if not p.get('fail')]
    hits = r.get('hits') or []
    jobs = [j for j in r.get('jobs', []) if j.get('t1520')]
    for i, p in enumerate(ok):
        h = hits[i] if i < len(hits) else {}
        js = sorted([j for j in jobs if str(j['pid']) == p['pid']], key=lambda j: j['goDay'])
        sd = p.get('seeded'); free = h.get('free')
        xs = [dd['t'][i] for dd in r['days'] if i < len(dd['t'])]
        pis = [t[11] for t in xs if t[11] is not None]; nms = [t[18] for t in xs if t[18] is not None]; mbs = [t[8] for t in xs if t[8] is not None]
        why, whyK = '', None
        if sd is None: why, whyK = '막힌 날 없음(꾸밈 0)', 'noblk'
        elif not js:
            if pis and max(pis) >= 1: why, whyK = '주인이 곁(π = 1) — 한계편익 < 0(회부 5 그대로)', 'present'
            elif nms and max(nms) == 0: why, whyK = f'나설 몸 0 — 몸이 다 나가 있음({len(nms)}날)', 'nobody'
            else: why, whyK = ('한계편익 ' + fx(max(mbs), 2) if mbs else '셈 0'), 'mb'
        old = pk.get((s, p['pid']), {})
        c = dict(seed=s, pid=p['pid'], v=p['vname'], cls=p['cls'], pop=p['pop0'], size=p['size'], n=p['n'], opp=p['opp'], seeded=sd, free=free, raids=len(js), why=why, whyK=whyK,
                 oldK=old.get('whyK'), oldRaids=old.get('raids'), oldFree=old.get('free'))
        claims.append(c)
        for j in js:
            R = j['t1520']; V = R.get('vil') or {}
            raids.append(dict(seed=s, pid=p['pid'], v=p['vname'], cls=p['cls'], pop=p['pop0'], size=p['size'], opp=p['opp'], go=j['goDay'], home=j.get('homeDay'), bodies=j['pids'],
                              jobs=[b.get('job') for b in (R.get('party') or [])], party=R.get('party') or [], nCalc=R.get('nCalc'), T=R.get('T'), W=R.get('W'), w=R.get('w'), MB=R.get('MB'),
                              N=V.get('N'), pool=V.get('pool'), poolE=V.get('poolE'), kap=V.get('kap'), cbar=V.get('cbar'), foodS=V.get('foodS'),
                              freed=R.get('freed'), left=R.get('left'), work=R.get('work'), eaten=R.get('eaten'), back=R.get('back'), unclaimed=j.get('unclaimed'), st=j['st']))
        oldS = f"{old.get('raids', '—')} · {(old['free'] - old['seeded']) if (old.get('free') is not None and old.get('seeded') is not None) else '—'} · {old.get('whyK') or '풀림'}" if old else '—'
        newS = f"{len(js)} · {' / '.join(','.join(b.get('job') or '?' for b in (j['t1520'].get('party') or [])) for j in js) or '—'} · {(free - sd) if (free is not None and sd is not None) else '—'}"
        row(s, f"{p['vname']}({p['cls']}) · {p['size']}×{p['size']} · {p['opp']}", p['pop0'], sd if sd is not None else '—', oldS, newS, why)
OUT['claims'] = claims; OUT['raids'] = raids
# ── ② 모음 ────────────────────────────────────────────────────────────────────────
H('② 모음 — 안 풀리던 사유지(앞 까닭 "나설 몸 0") · 주인이 곁 · 명분이 선 사유지 전부')
seeded = [c for c in claims if c['seeded'] is not None]
nob = [c for c in seeded if c['oldK'] == 'nobody']
nobFree = [c for c in nob if c['free'] is not None]; nobRaid = [c for c in nob if c['raids'] > 0]
pres = [c for c in seeded if c['oldK'] == 'present']
allFree = [c for c in seeded if c['free'] is not None]
prevFree = [c for c in seeded if c['oldFree'] is not None]
row('갈래', '사유지', '토벌 선 곳', '다 풀린 곳', '다 풀린 날(꾸민 뒤) 가운데 · 범위', '토벌 수')
row(*(['---'] * 6))
def fd(cs):
    a = [c['free'] - c['seeded'] for c in cs if c['free'] is not None]
    return f"{fx(med(a))} · {min(a) if a else '—'} ~ {max(a) if a else '—'}"
row('앞에서 "나설 몸 0"', len(nob), len(nobRaid), len(nobFree), fd(nob), sum(c['raids'] for c in nob))
row('앞에서 주인이 곁', len(pres), sum(1 for c in pres if c['raids'] > 0), sum(1 for c in pres if c['free'] is not None), fd(pres), sum(c['raids'] for c in pres))
row('명분이 선 사유지 전부(뒤)', len(seeded), sum(1 for c in seeded if c['raids'] > 0), len(allFree), fd(seeded), sum(c['raids'] for c in seeded))
row('명분이 선 사유지 전부(앞)', len(seeded), sum(1 for c in seeded if (c['oldRaids'] or 0) > 0), len(prevFree), '—', sum((c['oldRaids'] or 0) for c in seeded))
stillNot = [c for c in seeded if c['free'] is None]
OUT['sum'] = dict(seeded=len(seeded), nobody=len(nob), nobodyRaided=len(nobRaid), nobodyFreed=len(nobFree), present=len(pres), presentRaided=sum(1 for c in pres if c['raids'] > 0),
                  freed=len(allFree), prevFreed=len(prevFree), raids=len(raids), stillNot=[(c['seed'], c['v'], c['size'], c['opp'], c['why'], c['oldK']) for c in stillNot])
MD.append(''); MD.append('* 다 안 풀린 사유지: ' + ('; '.join(f"{c['seed']} {c['v']} {c['size']}×{c['size']} {c['opp']} — {c['why'] or ('토벌 ' + str(c['raids']) + '번 · 남은 칸')}(앞 {c['oldK'] or '풀림'})" for c in stillNot) or '없음'))
# ── ③ 간 몸 직업 · 몸값 · 그 마을 그날 일손 ─────────────────────────────────────────────
H('③ 간 몸 — 직업 · 몸값 · 그 마을 그날 일손(떠난 날)')
jc = {}
for x in raids:
    for jb in x['jobs']: jc[jb] = jc.get(jb, 0) + 1
tot = sum(jc.values()) or 1
war, hun = jc.get('warrior', 0), jc.get('hunter', 0)
oth = tot - war - hun if jc else 0
row('간 몸', '전사', '사냥꾼', '그 밖', '직업별')
row(*(['---'] * 5))
row(sum(jc.values()), f"{war}({100 * war / tot:.0f} %)", f"{hun}({100 * hun / tot:.0f} %)", f"{oth}({100 * oth / tot:.0f} %)", ' · '.join(f'{k} {v}' for k, v in sorted(jc.items(), key=lambda t: -t[1])))
OUT['jobs'] = dict(n=sum(jc.values()), war=war, hunt=hun, other=oth, by=jc, pct=dict(war=100 * war / tot, hunt=100 * hun / tot, other=100 * oth / tot))
MD.append('')
row('시드', '사유지', '떠난 날', '간 몸(셈 n*)', '간 몸 직업 · 하루 버는 값 e · 몸값 c', '그 마을 사람 N', '나설 수 있던 몸(판 자 몸 상한)', '나설 몸 버는 값 합(사람-날/날)', '한 번 치 T(몸-날)', '그 마을 하루 일손 가운데 토벌 몫 T ÷ N', 'κ', '곳간(날치)')
row(*(['---'] * 12))
for x in raids:
    pe = sum((b.get('e') or 0) for b in x['party']); out_days = (x['T'] or 0) / max(1, x['bodies'])
    frac = (pe * out_days / x['poolE']) if x['poolE'] else None
    fdays = (x['foodS'] / x['N']) if (x['foodS'] is not None and x['N']) else None
    x['fdays'] = fdays; x['laborFrac'] = frac
    x['tn'] = (x['T'] / x['N']) if (x['T'] is not None and x['N']) else None
    row(x['seed'], f"{x['v']} {x['size']}×{x['size']} {x['opp']}", x['go'], f"{x['bodies']}({fx(x['nCalc'], 2)})", ' · '.join(f"{b.get('job')} {fx(b.get('e'), 2)} · {fx(b.get('c'), 2)}" for b in x['party']),
        x['N'], x['pool'], fx(x['poolE'], 2), fx(x['T'], 3), (f"{100 * x['tn']:.2f} %" if x['tn'] is not None else '—'), fx(x['kap'], 3), fx(fdays, 1))
tnl = [x['tn'] for x in raids if x.get('tn') is not None]
OUT['labor'] = dict(tnMed=med(tnl), tnMax=max(tnl) if tnl else None, Tmed=med([x['T'] for x in raids if x['T'] is not None]), poolMed=med([x['pool'] for x in raids if x['pool'] is not None]))
MD.append(''); MD.append(f"* 그 마을 그날 일손 가운데 토벌 몫(T ÷ N) 가운데 {100 * (med(tnl) or 0):.2f} % · 가장 큼 {100 * (max(tnl) if tnl else 0):.2f} % · 나설 수 있던 몸 가운데 {med([x['pool'] for x in raids if x['pool'] is not None])}")
# ── ④ 굶는 마을 ──────────────────────────────────────────────────────────────────
H('④ 굶는 마을 — 떠난 날 곳간(날치 = 곳간 식량 ÷ 사람) · 명분이 선 날마다 곳간과 떼어 둔 x(부호)')
starv1 = [x for x in raids if x.get('fdays') is not None and x['fdays'] < 1]
starv30 = [x for x in raids if x.get('fdays') is not None and x['fdays'] < 30]
row('떠난 토벌', '하루치 밑(굶음 — 오늘 다 못 먹는다)', '30날치 밑(econ 기근 문의 자리)', '떠난 날 곳간 날치 가운데 · 가장 작음', 'κ 가운데 · 가장 작음')
row(*(['---'] * 5))
fdl = [x['fdays'] for x in raids if x.get('fdays') is not None]; kl = [x['kap'] for x in raids if x.get('kap') is not None]
row(len(raids), len(starv1), len(starv30), f"{fx(med(fdl), 1)} · {fx(min(fdl), 1) if fdl else '—'}", f"{fx(med(kl), 3)} · {fx(min(kl), 3) if kl else '—'}")
#   명분이 선 날마다(선 위 · 집에 있는 날) — 곳간 날치 갈래별 x 가운데 · 그날 떠난 몫
bins = [(0, 1), (1, 10), (10, 30), (30, 60), (60, 1e9)]
agg = {b: [] for b in bins}
for s in SEEDS:
    r = load(f'SEED_{s}')
    if not r: continue
    ok = [p for p in r['placed'] if not p.get('fail')]
    for dd in r['days']:
        for i, t in enumerate(dd['t']):
            if i >= len(ok) or t[0] < TH or t[7] is None: continue
            pop = t[13] or 0
            if not pop: continue
            f = (t[14] or 0) / pop
            for b in bins:
                if b[0] <= f < b[1]: agg[b].append((t[7], t[19] if len(t) > 19 else None)); break
MD.append('')
row('곳간 날치', '명분이 선 날(사유지-날)', 'x 가운데(몸-날/날)', 'x > 0 인 몫', 'κ 가운데')
row(*(['---'] * 5))
OUT['starve'] = dict(raids=len(raids), under1=len(starv1), under30=len(starv30), fdaysMed=med(fdl), fdaysMin=min(fdl) if fdl else None, kapMed=med(kl), kapMin=min(kl) if kl else None,
                     under1List=[(x['seed'], x['v'], x['go'], round(x['fdays'], 2)) for x in starv1], bins={})
for b in bins:
    a = agg[b]; xs = [q[0] for q in a]; ks = [q[1] for q in a if q[1] is not None]
    lab = f"{b[0]} ~ {b[1] if b[1] < 1e8 else '∞'}"
    row(lab, len(a), fx(med(xs), 5), f"{(100 * sum(1 for x in xs if x > 1e-12) / len(xs)):.0f} %" if xs else '—', fx(med(ks), 3))
    OUT['starve']['bins'][lab] = dict(n=len(a), xMed=med(xs), pos=(sum(1 for x in xs if x > 1e-12) / len(xs)) if xs else None, kapMed=med(ks))
# ── ⑤ 몸 ∞ 팔(제품 기본 몸 수 · 1020 × 300날) ─────────────────────────────────────────────
def infArm(tag, title, key):
    r = load(tag)
    if not r: return
    H(title)
    ok = [p for p in r['placed'] if not p.get('fail')]; hits = r.get('hits') or []
    jobs = sorted([j for j in r.get('jobs', []) if j.get('t1520')], key=lambda j: j['goDay'])
    row('사유지(마을 · 무리 · 크기 · 상대)', '꾸민 날', '떠난 날', '간 몸(셈 n*)', '간 몸 직업 · e · s', '나설 수 있던 몸 · 사람', '곳간(날치) · κ', '한 번 치 T · T ÷ N', '푼 칸 · 남은 칸')
    row(*(['---'] * 9))
    jc2 = {}; inf = []
    for j in jobs:
        R = j['t1520']; V = R.get('vil') or {}; p = next((q for q in ok if q['pid'] == str(j['pid'])), {})
        for b in R.get('party') or []: jc2[b.get('job')] = jc2.get(b.get('job'), 0) + 1
        fdy = (V.get('foodS') / V.get('N')) if V.get('N') else None
        inf.append(dict(v=j['vname'], go=j['goDay'], n=j['pids'], nCalc=R.get('nCalc'), jobs=[b.get('job') for b in R.get('party') or []], pool=V.get('pool'), N=V.get('N'), fdays=fdy, kap=V.get('kap'), T=R.get('T'), freed=R.get('freed'), left=R.get('left')))
        row(f"{j['vname']}({p.get('cls')}) · {p.get('size')}×{p.get('size')} · {p.get('opp')}", p.get('seeded'), j['goDay'], f"{j['pids']}({fx(R.get('nCalc'), 2)})", ' · '.join(f"{b.get('job')} {fx(b.get('e'), 2)} · {fx(b.get('s'), 2)}" for b in R.get('party') or []),
            f"{V.get('pool')} · {V.get('N')}", f"{fx(fdy, 1)} · {fx(V.get('kap'), 3)}", f"{fx(R.get('T'), 3)} · {(100 * R.get('T') / V.get('N')):.2f} %" if V.get('N') else '—', f"{R.get('freed')} · {R.get('left')}")
    t2 = sum(jc2.values()) or 1
    seeded2 = [p for i, p in enumerate(ok) if p.get('seeded') is not None]
    freed2 = [p for i, p in enumerate(ok) if p.get('seeded') is not None and i < len(hits) and hits[i].get('free') is not None]
    MD.append(''); MD.append(f"* 간 몸 {sum(jc2.values())}: " + ' · '.join(f"{k} {v}({100 * v / t2:.0f} %)" for k, v in sorted(jc2.items(), key=lambda t: -t[1])) + f" · 명분이 선 사유지 {len(seeded2)} · 다 풀린 곳 {len(freed2)} · 토벌 {len(jobs)}")
    OUT[key] = dict(raids=inf, jobs=jc2, seeded=len(seeded2), freed=len(freed2), n=sum(jc2.values()))

infArm('SEEDINF_1020', '⑤ 몸 ∞ 팔(`VILLAGE_NPC_CAP=Infinity` — 제품 기본 몸 수) · 1020 × 300날 · 같은 사유지 자리 규칙 · 같은 꾸밈 — 고를 몸이 있는 판(보낼 몸 ⌊n*⌋)', 'inf')
infArm('SEEDINF_1020_반올림', '⑥ 몸 ∞ 팔 — 고치기 앞(보낼 몸 반올림 · 커밋 484335b6f) · 같은 판 — 농촌3 이 n* 1.75 에 둘을 보내 한 칸을 남겼다', 'infRound')
json.dump(OUT, open(os.path.join(D, '표.json'), 'w'), ensure_ascii=False, indent=1)
open(os.path.join(D, '표.md'), 'w').write('# T1520 덧붙임 여섯 — 판 표(`도구/ana.py`)\n' + '\n'.join(MD) + '\n')
print('ok', len(claims), 'claims ·', len(raids), 'raids')

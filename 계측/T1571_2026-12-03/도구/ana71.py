#!/usr/bin/env python3
# T1571 판 표 — 시드 42 · 400날 · OFF ↔ ON(T1536_DECAY_REST=2) × 흔들림 날 n(0 · 50 · 60 · 70 · 80 · 90)
#   python3 ana71.py [runs 폴더] [출력 폴더]   (판 JSON `<tag>-42.json` · `probe.json` — 읽기만)
import json, os, sys, glob
HERE = os.path.dirname(os.path.abspath(__file__))
R = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/runs1571'
OUT = sys.argv[2] if len(sys.argv) > 2 else os.path.join(HERE, '..', '표')
os.makedirs(OUT, exist_ok=True)
NS = [0, 50, 60, 70, 80, 90]
TAGS = [f'{a}_n{n}' for n in NS for a in ('OFF', 'ON')]
SKEYS = ['n', 'H', 'mb', 'B', 'lj', 'w', 'f', 'fa', 'ru', 'hc']

def load(tag):
    d = os.path.join(R, tag)
    fs = [f for f in glob.glob(os.path.join(d, '*.json')) if os.path.basename(f) != 'probe.json']
    p = os.path.join(d, f'{tag}-42.json')
    jf = p if os.path.exists(p) else (fs[0] if fs else None)
    if not jf or not os.path.exists(os.path.join(d, 'probe.json')): return None
    return json.load(open(jf)), json.load(open(os.path.join(d, 'probe.json')))

def vsum(day, k): return sum(x or 0 for x in day['V'][k])
def avg(xs): xs = list(xs); return sum(xs) / len(xs) if xs else 0

def metrics(J, P):
    names = J['names']; rows = J['rows']; lr = rows[-1]
    assert list(P['vil']) == list(names), '마을 이름 차례가 다르다'
    days = P['days']; last = days[-1]; D = {x['d']: x for x in days}
    late = [x for x in days if 200 <= x['d'] <= 400]
    emp = [names[i] for i, n in enumerate(lr[1]) if n == 0]
    minPop = {}
    for r in rows:
        if r[0] < 100: continue
        for i, n in enumerate(r[1]):
            if names[i] not in minPop or n < minPop[names[i]][0]: minPop[names[i]] = (n, r[0])
    return dict(pop=sum(lr[1]), dead=J['deadTot'], empty=len(emp), emptyNames=emp, houses=last['houses'],
        ljEnd=vsum(last, 'lj'), ljLate=avg(vsum(x, 'lj') for x in late),
        faEnd=vsum(last, 'fa'), faLate=avg(vsum(x, 'fa') for x in late),
        woodEnd=vsum(last, 'w'), foodEnd=vsum(last, 'f'), ruTot=sum(vsum(x, 'ru') for x in days),
        lastDay=last['d'], lastRow=lr[0],
        endPop={names[i]: lr[1][i] for i in range(len(names))},
        minPop={k: list(v) for k, v in minPop.items()},
        deadV={names[i]: lr[3][i] for i in range(len(names))}), D, names

M, DAYS, NAMES = {}, {}, None
for t in TAGS:
    x = load(t)
    if not x: continue
    m, D, nm = metrics(*x)
    if NAMES is None: NAMES = nm
    assert nm == NAMES, '판마다 마을 차례가 다르다'
    M[t] = m; DAYS[t] = D
f0 = lambda v: f'{v:,.0f}'; f1 = lambda v: f'{v:,.1f}'; f3 = lambda v: f'{v:,.3f}'
sg = lambda v: f'{v:+,.0f}'; sg1 = lambda v: f'{v:+,.1f}'

# 1 짝표
o = ['# T1571 짝표 — 시드 42 · 400날 · OFF ↔ ON(T1536_DECAY_REST=2)\n', f'판 {len(M)} / 12\n',
     '| 판 | 인구(400) | 굶어 죽음 | 빈 마을 | 집(채) | 나무꾼 끝 | 나무꾼 200~400 평균 | 농부 끝 | 농부 200~400 평균 | 곳간 통나무 끝 | 곳간 food 끝 | 손질 품 합 |', '|---|---|---|---|---|---|---|---|---|---|---|---|']
for t in TAGS:
    m = M.get(t)
    if not m: o.append(f'| {t} | (판 없음) |'); continue
    o.append(f"| {t} | {m['pop']:,} | {m['dead']:,} | {m['empty']}{(' (' + ' · '.join(m['emptyNames']) + ')') if m['emptyNames'] else ''} | {m['houses']:,} | {m['ljEnd']} | {f1(m['ljLate'])} | {m['faEnd']} | {f1(m['faLate'])} | {f0(m['woodEnd'])} | {f0(m['foodEnd'])} | {f0(m['ruTot'])} |")
o += ['', '## 짝 표(ON − OFF)\n', '| n | ON÷OFF 인구 | Δ굶어 죽음 | Δ빈 마을 | Δ나무꾼(200~400 평균) | 부호 |', '|---|---|---|---|---|---|']
worse = 0; npair = 0
for n in NS:
    a, b = M.get(f'OFF_n{n}'), M.get(f'ON_n{n}')
    if not (a and b): o.append(f'| {n} | (짝 없음) |'); continue
    npair += 1; w = b['pop'] < a['pop']; worse += w
    o.append(f"| {n} | {f3(b['pop'] / a['pop'])} | {sg(b['dead'] - a['dead'])} | {sg(b['empty'] - a['empty'])} | {sg1(b['ljLate'] - a['ljLate'])} | {'ON < OFF' if w else 'ON ≥ OFF'} |")
def summ(arm):
    v = [M[f'{arm}_n{n}']['pop'] for n in NS if f'{arm}_n{n}' in M]
    return (avg(v), min(v), max(v)) if v else (0, 0, 0)
so, sn = summ('OFF'), summ('ON')
o += ['', '## 모음\n', '| 팔 | 인구 평균 | 가장 낮음 | 가장 높음 |', '|---|---|---|---|',
      f'| OFF 여섯 | {f1(so[0])} | {so[1]:,} | {so[2]:,} |', f'| ON 여섯 | {f1(sn[0])} | {sn[1]:,} | {sn[2]:,} |', '', f'ON < OFF 인 짝: {worse} / {npair}']
open(os.path.join(OUT, '짝표.md'), 'w').write('\n'.join(o) + '\n')

# 2 out71.json
js = {t: {k: v for k, v in m.items()} for t, m in M.items()}
s = json.dumps(js, ensure_ascii=False, separators=(',', ':'))
open(os.path.join(OUT, 'out71.json'), 'w').write(s)

# 3 마을표
offs = [t for t in M if t.startswith('OFF')]; ons = [t for t in M if t.startswith('ON')]
vr = []
for v in NAMES:
    eo = avg(M[t]['endPop'][v] for t in offs); en = avg(M[t]['endPop'][v] for t in ons)
    isE = lambda t: M[t]['endPop'][v] == 0 or M[t]['minPop'][v][0] == 0
    emOn = sum(isE(t) for t in ons); emOff = sum(isE(t) for t in offs)
    half = sum(M[t]['endPop'][v] < eo / 2 for t in ons)
    vr.append((en - eo, v, eo, en, emOn, emOff, half))
vr.sort(key=lambda r: (r[0], r[1]))
hdr = ['| 마을 | OFF 끝 인구 평균 | ON 끝 인구 평균 | 차(ON−OFF) | ON 에서 빈 횟수 | OFF 에서 빈 횟수 | ON 끝 인구 < OFF 평균의 절반 |', '|---|---|---|---|---|---|---|']
row = lambda r: f'| {r[1]} | {f1(r[2])} | {f1(r[3])} | {sg1(r[0])} | {r[4]} | {r[5]} | {r[6]} |'
o = ['# T1571 마을표 — OFF 여섯 ↔ ON 여섯 끝 인구(날 400)\n', '"빈 횟수" = 끝 인구 0 이거나 날 100 뒤 한 번이라도 0 이 된 판 수.\n', '## 차가 가장 나쁜 열 마을\n'] + hdr + [row(r) for r in vr[:10]] + ['', '## 나머지\n'] + hdr + [row(r) for r in vr[10:]]
open(os.path.join(OUT, '마을표.md'), 'w').write('\n'.join(o) + '\n')
TARGET = [r[1] for r in vr[:2]] + [r[1] for r in vr[2:] if r[4] >= 3]   # 맨 위 둘 + ON 에서 세 번 넘게 빈 마을 덧붙임

# 4 흐름표
def at(t, d):
    D = DAYS[t]
    while d not in D and d > 0: d -= 1
    return D[d]
FL = [('인구', lambda x: vsum(x, 'n')), ('나무꾼', lambda x: vsum(x, 'lj')), ('농부', lambda x: vsum(x, 'fa')), ('곳간 통나무', lambda x: vsum(x, 'w')),
      ('곳간 food', lambda x: vsum(x, 'f')), ('손질 품(그날)', lambda x: vsum(x, 'ru')), ('침상 문 칸', lambda x: vsum(x, 'mb')),
      ('실제 침상', lambda x: vsum(x, 'B')), ('econ 주거', lambda x: vsum(x, 'H'))]
dl = list(range(0, 401, 20))
flow = {nm: [(avg(fn(at(t, d)) for t in offs), avg(fn(at(t, d)) for t in ons)) for d in dl] for nm, fn in FL}
o = ['# T1571 흐름표 — 모든 마을 합 · OFF 여섯 평균 ↔ ON 여섯 평균(각 칸 "OFF ↔ ON")\n', '| 날 | ' + ' | '.join(nm for nm, _ in FL) + ' |', '|---|' + '---|' * len(FL)]
for i, d in enumerate(dl):
    o.append(f'| {d} | ' + ' | '.join(f'{f1(flow[nm][i][0])} ↔ {f1(flow[nm][i][1])}' for nm, _ in FL) + ' |')
o += ['', '## ON 이 OFF 와 처음 5 % 넘게 갈라지는 칸(|ON÷OFF − 1| > 0.05)\n', '| 지표 | 처음 갈라진 날 | OFF ↔ ON |', '|---|---|---|']
SPLIT = {}
for nm, _ in FL:
    hit = None
    for i, d in enumerate(dl):
        a, b = flow[nm][i]
        if a == 0 and b == 0: continue
        if (abs(b / a - 1) > 0.05) if a else True: hit = (d, a, b); break
    SPLIT[nm] = hit
    o.append(f'| {nm} | {hit[0] if hit else "(없음)"} | {f"{f1(hit[1])} ↔ {f1(hit[2])}" if hit else "—"} |')
open(os.path.join(OUT, '흐름표.md'), 'w').write('\n'.join(o) + '\n')

# 5 과녁날표
o = ['# T1571 과녁날표 — 마을표 맨 위 두 마을\n']
vi = {v: i for i, v in enumerate(NAMES)}
def vv(t, d, k, v): return at(t, d)['V'][k][vi[v]] or 0
for v in TARGET:
    o += [f'## {v}\n', '날마다 OFF 여섯 평균 ↔ ON 여섯 평균\n', '| 날 | ' + ' | '.join(SKEYS) + ' |', '|---|' + '---|' * len(SKEYS)]
    for d in dl:
        o.append(f'| {d} | ' + ' | '.join(f'{f1(avg(vv(t, d, k, v) for t in offs))} ↔ {f1(avg(vv(t, d, k, v) for t in ons))}' for k in SKEYS) + ' |')
    o.append('')
    for n in NS:
        a, b = f'OFF_n{n}', f'ON_n{n}'
        if b in M and (M[b]['endPop'][v] == 0 or M[b]['minPop'][v][0] == 0) and a in M:
            o += [f'### {v} · 짝 n{n} (ON 에서 빈 판) — {a} ↔ {b} (끝 인구 {M[a]["endPop"][v]} ↔ {M[b]["endPop"][v]} · ON 가장 낮은 {M[b]["minPop"][v]})\n', '| 날 | ' + ' | '.join(SKEYS) + ' |', '|---|' + '---|' * len(SKEYS)]
            for d in dl:
                o.append(f'| {d} | ' + ' | '.join(f'{f1(vv(a, d, k, v))} ↔ {f1(vv(b, d, k, v))}' for k in SKEYS) + ' |')
            o.append('')
open(os.path.join(OUT, '과녁날표.md'), 'w').write('\n'.join(o) + '\n')

# 화면 요약
print('판', len(M), '/ 12; 끝 날', {t: (m['lastDay'], m['lastRow']) for t, m in M.items()})
print('OFF/ON 인구 평균·최저·최고', so, sn, 'ON<OFF', worse, '/', npair)
print('과녁', [(v, avg(M[t]['endPop'][v] for t in offs), avg(M[t]['endPop'][v] for t in ons)) for v in TARGET])
print('갈라짐', SPLIT)
print('json bytes', len(s))

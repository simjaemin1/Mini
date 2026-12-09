#!/usr/bin/env python3
# T1585 표 기계 — runs1585/<TAG>/probe.json 을 읽어 판 표 · 마을 표 · 작은 마을 날 표를 낸다(읽기만).
#   python3 -I ana85.py <runs 폴더> <표 폴더>
import json, os, sys
RD, OD = sys.argv[1], sys.argv[2]
ARMS, SEEDS = ['OFF', 'DOOR', 'DECAY'], [1020, 7, 42]
def load(tag):
    f = os.path.join(RD, tag, 'probe.json')
    if not os.path.exists(f): return None
    d = json.load(open(f))
    return d if d.get('days') else None
R = {(a, s): load(f'{a}_{s}') for a in ARMS for s in SEEDS}
def at(d, day):   # day 이하 마지막 줄
    x = None
    for r in d['days']:
        if r['d'] <= day: x = r
    return x
def winters(d):   # 겨울 덩어리 [(첫날, 끝날)]
    out, cur = [], None
    for r in d['days']:
        if r['w'] == 1:
            if cur is None: cur = [r['d'], r['d']]
            else: cur[1] = r['d']
        elif cur is not None: out.append(tuple(cur)); cur = None
    if cur is not None: out.append(tuple(cur))
    return out
def summ(d):
    names, days = d['vil'], d['days']
    last = days[-1]; L = last['d']
    y1 = at(d, 365)
    s = {'last': L, 'pop': sum(last['V']['n']), 'pop365': sum(y1['V']['n']) if y1 else None,
         'empty': [names[i] for i, n in enumerate(last['V']['n']) if n == 0],
         'fd': sum(last['V']['fd']), 'dt': sum(last['V']['dt']),
         'fd365': sum(y1['V']['fd']) if y1 else None,
         'births': sum(sum(r['V']['b']) for r in days[1:]),
         'b365': sum(sum(r['V']['b']) for r in days[1:] if r['d'] <= 365)}
    W = winters(d); s['winters'] = W
    if W:
        a, b = W[0]; pre = at(d, a - 1) or days[0]; post = at(d, b + 1)
        if post:
            s['w1alive'] = sum(1 for n in post['V']['n'] if n > 0)
            s['w1died'] = [names[i] for i in range(len(names)) if pre['V']['n'][i] > 0 and post['V']['n'][i] == 0]
            s['w1fd'] = sum(post['V']['fd']) - sum(pre['V']['fd'])
            s['w1d'] = (a, b)
    # 한 해 끝 곳간 — 날 365 · 730 마을별 · 그 해 마을별 최저
    for tag, lo, hi in (('y1', 1, 365), ('y2', 366, 730)):
        e = at(d, hi)
        if not e or e['d'] < hi - 5: continue
        alive = [i for i, n in enumerate(e['V']['n']) if n > 0]
        endfe = sorted(((e['V']['fe'][i], names[i], e['V']['n'][i]) for i in alive))
        mins = {}
        for r in days:
            if lo <= r['d'] <= hi:
                for i, f in enumerate(r['V']['fe']):
                    if r['V']['n'][i] > 0: mins[i] = min(mins.get(i, 1e18), f)
        s[tag] = {'endLow': endfe[:5], 'endZero': sum(1 for x in endfe if x[0] <= 0.5), 'minZero': sum(1 for v in mins.values() if v <= 0.5), 'nAlive': len(alive)}
    return s
S = {k: summ(v) for k, v in R.items() if v}
os.makedirs(OD, exist_ok=True)
L = []
L.append('# T1585 판 표 (서버 자 · 가상 시계 · 집 행위 끔 · 교역 몸 0 · 730날)\n')
L.append('OFF = 기본(문 끔) · DOOR = `T1297_BIRTH_FOOD=1` + `T1306_BIRTH_GRADE=1` · DECAY = DOOR + `T1438_DECAY=1` `T1454_SLOW=1` `T1536_DECAY_REST=2`.\n')
L.append('| 판 | 끝 날 | 인구 365 | 인구 끝 | 빈 마을(끝) | 굶어 죽음 365 / 끝 | 죽음 합 끝 | 출생 365 / 끝 | 첫 겨울(날) 넘긴 마을 · 그 겨울에 빈 마을 · 그 겨울 굶어 죽음 | 날 365 곳간 0 마을 · 해 안 한 번이라도 0 | 날 730 곳간 0 · 해 안 0 |')
L.append('|---|---|---|---|---|---|---|---|---|---|---|')
for s_ in SEEDS:
    for a in ARMS:
        x = S.get((a, s_))
        if not x: L.append(f'| {a}_{s_} | (없음) |'); continue
        w = f"{x.get('w1alive','—')} · {', '.join(x.get('w1died',[])) or '0'} · {x.get('w1fd','—')} ({x.get('w1d','')})"
        y1 = x.get('y1'); y2 = x.get('y2')
        L.append(f"| {a}_{s_} | {x['last']} | {x['pop365']} | {x['pop']} | {len(x['empty'])} {('(' + ', '.join(x['empty']) + ')') if x['empty'] else ''} | {x['fd365']} / {x['fd']} | {x['dt']} | {x['b365']} / {x['births']} | {w} | {(str(y1['endZero']) + ' · ' + str(y1['minZero'])) if y1 else '—'} | {(str(y2['endZero']) + ' · ' + str(y2['minZero'])) if y2 else '—'} |")
L.append('\n## 한 해 끝 곳간 — 가장 낮은 다섯 마을(살아 있는 마을 · 식량 일치 · 사람)\n')
for s_ in SEEDS:
    for a in ARMS:
        x = S.get((a, s_))
        if not x: continue
        for t in ('y1', 'y2'):
            if t in x: L.append(f"- {a}_{s_} {t}: " + ' · '.join(f"{n} {f:.0f}({p})" for f, n, p in x[t]['endLow']))
open(os.path.join(OD, '판표.md'), 'w').write('\n'.join(L) + '\n')
# 마을 표 — 시드마다 마을별 끝 인구 · 최저 인구(날 60 뒤) · 굶어 죽음 (OFF ↔ DOOR ↔ DECAY)
M = ['# 마을 표 — 마을별 끝 인구 / 날 60 뒤 최저 인구 / 굶어 죽음 끝 (OFF ↔ DOOR ↔ DECAY)\n']
worst = {}
for s_ in SEEDS:
    ds = {a: R.get((a, s_)) for a in ARMS}
    if not ds['OFF'] or not ds['DOOR']: continue
    names = ds['OFF']['vil']
    M.append(f'\n## 시드 {s_}\n\n| 마을 | ' + ' | '.join(f'{a} 끝 · 최저 · 굶음' for a in ARMS if ds[a]) + ' |')
    M.append('|---|' + '---|' * sum(1 for a in ARMS if ds[a]))
    for i, nm in enumerate(names):
        cells = []
        for a in ARMS:
            d = ds[a]
            if not d: continue
            lastn = d['days'][-1]['V']['n'][i]; mn = min(r['V']['n'][i] for r in d['days'] if r['d'] >= 60); fd = d['days'][-1]['V']['fd'][i]
            cells.append(f'{lastn} · {mn} · {fd}')
            worst.setdefault((a, nm), []).append(lastn)
        M.append(f'| {nm} | ' + ' | '.join(cells) + ' |')
open(os.path.join(OD, '마을표.md'), 'w').write('\n'.join(M) + '\n')
# 작은 마을 — 어느 팔에서든 출생 상한 hc ≤ 26 인 날이 날 100 ~ 300 에 있는 마을 · 빈 적이 있으면 날 표
K = ['# 작은 마을 날 표 (출생 상한 ≤ 26 · 어느 판에서든 빈 마을)\n']
for s_ in SEEDS:
    for a in ARMS:
        d = R.get((a, s_))
        if not d: continue
        names = d['vil']
        for i, nm in enumerate(names):
            small = any((r['V']['hc'][i] or 999) <= 26 for r in d['days'] if 100 <= r['d'] <= 300)
            died = any(r['V']['n'][i] == 0 for r in d['days'] if r['d'] >= 30)
            if not (small and died): continue
            K.append(f'\n### {a}_{s_} · {nm}\n\n| 날 | 겨울 | 인구 | 상한 | 곳간 | 농부 | 출생 문 몫 | 그날 선 사람 | 굶어 죽음 누계 |\n|---|---|---|---|---|---|---|---|---|')
            first0 = next(r['d'] for r in d['days'] if r['d'] >= 30 and r['V']['n'][i] == 0)
            for r in d['days']:
                if r['d'] % 20 == 0 or first0 - 30 <= r['d'] <= first0 and r['d'] % 5 == 0:
                    if r['d'] > first0 + 20: break
                    V = r['V']; K.append(f"| {r['d']} | {r['w']} | {V['n'][i]} | {V['hc'][i]} | {V['fe'][i]:.0f} | {V['fa'][i]} | {V['r'][i]} | {V['b'][i]} | {V['fd'][i]} |")
open(os.path.join(OD, '작은마을.md'), 'w').write('\n'.join(K) + '\n')
json.dump({f'{a}_{s}': {k: v for k, v in x.items()} for (a, s), x in S.items()}, open(os.path.join(OD, 'out85.json'), 'w'), ensure_ascii=False, indent=0)
print('runs', len(S), '·', ' '.join(f"{a}_{s}:{x['last']}d/{x['pop']}" for (a, s), x in S.items()))

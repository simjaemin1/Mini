#!/usr/bin/env python3
# T1619 표 기계 — ana85.py 확장(팔 OFF·DOOR·DECAY·NEW·NEWDECAY). 읽기만.
#   python3 -I ana19.py [표 폴더]   (기본 /home/claude/runs1619/표)
import json, os, sys
OD = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/runs1619/표'
R85, R19 = '/home/claude/runs1585', '/home/claude/runs1619'
SEEDS = [1020, 7, 42]
ARMS = ['OFF', 'DOOR', 'NEW', 'DECAY', 'NEWDECAY']
os.makedirs(OD, exist_ok=True)

def path(a, s):
    base = R19 if a.startswith('NEW') else R85
    return os.path.join(base, f'{a}_{s}', 'probe.json')
def load(f):
    if not os.path.exists(f): return None
    try: d = json.load(open(f))
    except Exception: return None
    return d if d.get('days') else None
R = {(a, s): load(path(a, s)) for a in ARMS for s in SEEDS}
R = {k: v for k, v in R.items() if v}

def at(d, day):
    x = None
    for r in d['days']:
        if r['d'] <= day: x = r
    return x
def pct(x, base): return f'{(x / base - 1) * 100:+.1f}%' if base else '—'

# (가) 판표
L = ['# T1619 판표 (서버 자 · 730날 · 끔비 = OFF 대비 마지막 날 인구)\n',
     '| 판 | 끝 날 | 인구 끝 | 끔비 | 인구 365 | 빈 마을(끝) | 한 번이라도 0 된 마을 | 굶어 죽음 합(끝) | 죽음 합(끝) |', '|---|---|---|---|---|---|---|---|---|']
S = {}
for s in SEEDS:
    for a in ARMS:
        d = R.get((a, s))
        if not d: continue
        names, days = d['vil'], d['days']; last = days[-1]; y1 = at(d, 365)
        ever = sorted({names[i] for r in days if r['d'] >= 1 for i, n in enumerate(r['V']['n']) if n == 0})
        empty = [names[i] for i, n in enumerate(last['V']['n']) if n == 0]
        x = dict(last=last['d'], pop=sum(last['V']['n']), pop365=sum(y1['V']['n']) if y1 and y1['d'] >= 360 else None,
                 empty=empty, ever=ever, fd=sum(last['V']['fd']), dt=sum(last['V']['dt']))
        S[(a, s)] = x
for s in SEEDS:
    for a in ARMS:
        x = S.get((a, s))
        if not x: continue
        off = S.get(('OFF', s))
        L.append(f"| {a}_{s} | {x['last']} | {x['pop']} | {pct(x['pop'], off['pop']) if off and a != 'OFF' else '—'} | {x['pop365']} | {len(x['empty'])} | {len(x['ever'])} | {x['fd']} | {x['dt']} |")
L.append('\n빈 마을 이름:\n')
for (a, s), x in S.items():
    L.append(f"- {a}_{s}: 끝 [{', '.join(x['empty'])}] · 한 번이라도 [{', '.join(x['ever'])}]")
open(os.path.join(OD, '판표.md'), 'w').write('\n'.join(L) + '\n')

# (나) 마을표 — 최솟값(날 ≥ 1)
def mins(d): return [min(r['V']['n'][i] for r in d['days'] if r['d'] >= 1) for i in range(len(d['vil']))]
M = ['# 마을표 — 마을별 최소 인구(날 1 이후) OFF | DOOR | NEW\n']
for s in SEEDS:
    ds = {a: R.get((a, s)) for a in ('OFF', 'DOOR', 'NEW')}
    if not all(ds.values()): M.append(f'\n## 시드 {s}: 자료 부족({[a for a in ds if not ds[a]]})'); continue
    mn = {a: mins(d) for a, d in ds.items()}; names = ds['OFF']['vil']
    M.append(f'\n## 시드 {s}\n\n| 마을 | OFF | DOOR | NEW |\n|---|---|---|---|')
    worse = []
    for i, nm in enumerate(names):
        M.append(f"| {nm} | {mn['OFF'][i]} | {mn['DOOR'][i]} | {mn['NEW'][i]} |")
        if mn['NEW'][i] < mn['DOOR'][i]: worse.append(f"{nm}({mn['DOOR'][i]}→{mn['NEW'][i]})")
    M.append(f"\nNEW 최솟값이 DOOR 보다 낮은 마을 {len(worse)}: {', '.join(worse) or '없음'}")
open(os.path.join(OD, '마을표.md'), 'w').write('\n'.join(M) + '\n')

# (다) 고비 마을
HARD = ['농촌9', '농촌14', '광산2', '농촌11', '농촌10', '농촌18', '농촌20']
H = ['# 고비 마을 일곱 — (최소 인구, 마지막 인구, fd 마지막) OFF | DOOR | NEW\n', '| 마을 | 시드 | OFF | DOOR | NEW | NEW 산 것 |', '|---|---|---|---|---|---|']
alive = {s: 0 for s in SEEDS}; have = {s: False for s in SEEDS}; pick = {}
for nm in HARD:
    for s in SEEDS:
        ds = {a: R.get((a, s)) for a in ('OFF', 'DOOR', 'NEW')}
        if not all(ds.values()): continue
        have[s] = True
        i = ds['OFF']['vil'].index(nm); cells = []; mn = {}
        for a, d in ds.items():
            ns = [r['V']['n'][i] for r in d['days'] if r['d'] >= 1]
            mn[a] = min(ns); cells.append(f"({mn[a]}, {d['days'][-1]['V']['n'][i]}, {d['days'][-1]['V']['fd'][i]})")
        ok = mn['NEW'] > 0; alive[s] += ok
        H.append(f"| {nm} | {s} | {' | '.join(cells)} | {'산' if ok else '죽음'} |")
        if s not in pick.get(nm, {}) : pick.setdefault(nm, {})[s] = mn['DOOR']
H.append('\n산 것(NEW 에서 n 한 번도 0 아님): ' + ' · '.join(f'시드 {s}: {alive[s]}/{len(HARD)}' for s in SEEDS if have[s]))
open(os.path.join(OD, '고비마을.md'), 'w').write('\n'.join(H) + '\n')
try:
    import matplotlib; matplotlib.use('Agg')
    import matplotlib.pyplot as plt
    from matplotlib import font_manager as fm
    for f in fm.findSystemFonts():
        if 'NotoSansCJK-Regular' in f: fm.fontManager.addfont(f)
    plt.rcParams['font.family'] = ['Noto Sans CJK KR', 'Noto Sans CJK JP', 'DejaVu Sans']
    plt.rcParams['axes.unicode_minus'] = False
    for nm in HARD:
        c = pick.get(nm)
        if not c: continue
        s = min(c, key=lambda k: (c[k], k))   # DOOR 에서 가장 작아진 시드
        ds = {a: R[(a, s)] for a in ('OFF', 'DOOR', 'NEW')}; i = ds['OFF']['vil'].index(nm)
        fig, ax = plt.subplots(3, 1, figsize=(10, 8), sharex=True)
        for a, col in zip(ds, ('#888888', '#d62728', '#1f77b4')):
            d = ds[a]; x = [r['d'] for r in d['days']]
            ax[0].plot(x, [r['V']['n'][i] for r in d['days']], color=col, label=a)
            ax[1].plot(x, [r['V']['fe'][i] for r in d['days']], color=col, label=a)
            ax[2].plot(x, [(r['V']['r'][i] if r['V']['r'][i] is not None else float('nan')) for r in d['days']], color=col, label=a)
        for k, t in enumerate(('n (pop)', 'fe (granary food)', 'r (door share)')): ax[k].set_ylabel(t); ax[k].grid(alpha=.3)
        ax[0].legend(); ax[2].set_xlabel('day'); ax[0].set_title(f'{nm} seed {s}')
        fig.tight_layout(); fig.savefig(os.path.join(OD, f'그림_{nm}_{s}.png'), dpi=90); plt.close(fig)
except Exception as e:
    print('그림 실패', e)

# (라) 계단
def mean_r(day_row):
    V = day_row['V']; v = [V['r'][i] for i in range(len(V['n'])) if V['n'][i] > 0 and V['hc'][i] is not None and V['n'][i] < V['hc'][i] and V['r'][i] is not None]
    return (sum(v) / len(v), len(v)) if v else (None, 0)
G = ['# 계단 검사 — 겨울 들머리(w 0→1) 앞뒤 이틀, 상한(hc) 밑 마을의 문 몫 r 평균 (값 · 마을 수)\n',
     '| 판 | 겨울 들머리 날 | a-2 | a-1 | a | a+1 | a+2 | 뛴 폭 (a+2) − (a-2) |', '|---|---|---|---|---|---|---|---|']
for s in SEEDS:
    for a_ in ('DOOR', 'NEW', 'DECAY', 'NEWDECAY'):
        d = R.get((a_, s))
        if not d: continue
        byd = {r['d']: r for r in d['days']}; prev = None
        for r in d['days']:
            if prev is not None and prev['w'] == 0 and r['w'] == 1:
                a = r['d']; vals = []
                for k in range(-2, 3):
                    row = byd.get(a + k); vals.append(mean_r(row) if row else (None, 0))
                f = lambda v: f'{v[0]:.2f} ({v[1]})' if v[0] is not None else '—'
                jump = f'{vals[4][0] - vals[0][0]:+.2f}' if vals[0][0] is not None and vals[4][0] is not None else '—'
                G.append(f"| {a_}_{s} | {a} | " + ' | '.join(f(v) for v in vals) + f' | {jump} |')
            prev = r
open(os.path.join(OD, '계단.md'), 'w').write('\n'.join(G) + '\n')
print('판', len(R), ' '.join(f"{a}_{s}:{x['pop']}" for (a, s), x in S.items()))
print('산 것', alive)

# (마) 랩↔서버 — 날 200 (시드 1020)
def row200(f, day=200):
    d = load(f)
    if not d: return None
    r = at(d, day)
    if not r or r['d'] < day: return None
    return dict(pop=sum(r['V']['n']), empty=sum(1 for n in r['V']['n'] if n == 0), fd=sum(r['V']['fd']))
sets = [('기본 자', {'OFF': R85 + '/OFF_1020/probe.json', 'DOOR': R85 + '/DOOR_1020/probe.json',
                     'NEW': (R19 + '/s200/NEW200_1020/probe.json') if os.path.exists(R19 + '/s200/NEW200_1020/probe.json') else R19 + '/NEW_1020/probe.json'})]
for nm in ('HOUSE', 'NOBANDIT'):
    sets.append((f'LS_{nm}', {a: f'{R19}/LS_{nm}_{a}/probe.json' for a in ('OFF', 'DOOR', 'NEW')}))
Z = ['# 랩↔서버 — 날 200 · 시드 1020 (LS_HOUSE = 집 행위 켬 · LS_NOBANDIT = 도적 끔)\n',
     '| 자 | 팔 | 날 200 인구 | 빈 마을 | 굶어 죽음 합 | 끔비 |', '|---|---|---|---|---|---|']
for nm, fs_ in sets:
    rows = {a: row200(f) for a, f in fs_.items()}
    for a in ('OFF', 'DOOR', 'NEW'):
        x = rows[a]
        if not x: Z.append(f'| {nm} | {a} | (없음/미완) | | | |'); continue
        o = rows['OFF']
        Z.append(f"| {nm} | {a} | {x['pop']} | {x['empty']} | {x['fd']} | {pct(x['pop'], o['pop']) if o and a != 'OFF' else '—'} |")
open(os.path.join(OD, '랩↔서버.md'), 'w').write('\n'.join(Z) + '\n')

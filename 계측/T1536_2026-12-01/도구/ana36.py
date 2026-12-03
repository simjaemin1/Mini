#!/usr/bin/env python3
# T1536 판 표 — 끔(OFF) ↔ 이음줄만(L1) ↔ 이음줄 + 추상 노후 걷음(L2) · 흔들림 자(NUDGE = 끔 + 날 50 한 마을 통나무 하나) × 시드 1020 · 7 · 42 · 두 해(730날)
#   python3 ana36.py <runs 폴더> > 판표.md   (판 JSON `<tag>-<seed>.json` · 계측기 `probe.json` — 읽기만)
import json, os, sys
R = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), 'runs')
SEEDS = [1020, 7, 42]
ARMS = [('OFF', '끔'), ('L1', '이음줄만'), ('L2', '이음줄 + 추상 노후 걷음'), ('NUDGE', '흔들림 자(끔 + 통나무 하나)')]
HW = 1.5   # econ 침상 하나 목재(`HOUSE_WOOD` — 판 자 = 집 행위 끔)

def load(tag, s):
    d = os.path.join(R, f'{tag}_{s}')
    try:
        J = json.load(open(os.path.join(d, f'{tag}_{s}-{s}.json'))); P = json.load(open(os.path.join(d, 'probe.json')))
    except Exception as e:
        return None
    return J, P

def metrics(J, P):
    days = P['days']; last = days[-1]; rows = J['rows']; lr = rows[-1]
    names = J['names']
    absum = sum(x['abs'] for x in days[:-1])   # 내일 닳게 할 몫의 합(마지막 날 것은 판 밖)
    built = 0.0
    for a, b in zip(days[:-1], days[1:]):
        built += max(0.0, b['H'] - a['H'] + a['abs'])
    y2 = [x for x in days if x['d'] >= 365]
    pmean = sum(x['pMed'] for x in y2 if x['pMed'] is not None) / max(1, sum(1 for x in y2 if x['pMed'] is not None))
    ljmean = sum(x['lj'] for x in y2) / max(1, len(y2))
    v = last.get('v') or {}
    emp = [names[i] for i, n in enumerate(lr[1]) if n == 0]
    #   마을별 — 끝 인구 · 두 해 가운데 가장 낮은 인구(날 100 뒤) · 굶어 죽음 누계
    minPop = {}
    for r in rows:
        if r[0] < 100: continue
        for i, n in enumerate(r[1]):
            if names[i] not in minPop or n < minPop[names[i]][0]: minPop[names[i]] = (n, r[0])
    return dict(pop=sum(lr[1]), eight=J['eight']['pop'], dead=J['deadTot'], empty=len(emp), emptyNames=emp, H=last['H'], gate=last['gate'], B=last['B'], beds=last['beds'],
                houses=last['houses'], absLogs=absum * HW, builtLogs=built * HW, repWood=v.get('wood', 0), repStone=v.get('stone', 0), frameRep=v.get('frameRep', 0), roofRep=v.get('roofRep', 0),
                noWood=v.get('noWood', 0), frameMed=v.get('frameMed'), roofMed=v.get('roofMed'), lj=last['lj'], ljY2=ljmean, pEnd=last['pMed'], pY2=pmean, wood=last['wood'],
                endPop={names[i]: lr[1][i] for i in range(len(names))}, minPop=minPop, deadV={names[i]: lr[3][i] for i in range(len(names))})

out = []
M = {}
#   ★[T1536 뒤 절반] 판 폴더가 없는 판(상자가 바뀌며 사라진 앞 11판)은 지난 `표/out36.json` 값을 그대로 쓴다(지어내지 않는다) — 그 파일에 없는 열(끝 인구 · 가장 낮은 인구 · 마을별 죽음)은 None → 표에 "—"
try: PRIOR = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '표', 'out36.json')))
except Exception: PRIOR = {}
for s in SEEDS:
    for tag, ko in ARMS:
        x = load(tag, s)
        if x: M[(tag, s)] = metrics(*x)
        elif f'{tag}_{s}' in PRIOR: M[(tag, s)] = dict(PRIOR[f'{tag}_{s}'], endPop=None, minPop=None, deadV=None, fromJson=1)
out.append('# T1536 판 표 — 끔 ↔ 이음줄만 ↔ 이음줄 + 추상 노후 걷음 · 흔들림 자 · 시드 1020 · 7 · 42 · 730날(서버 자 · 가상 시계 · 몸 상한 1 · 교역 몸 0 · 집 행위 끔 · `T1438_DECAY` · `T1454_SLOW` 켬)\n')
out.append('| 시드 · 팔 | 인구(730) · 끔비 | 굶어 죽음 누계 | 빈 마을 | 집(채) | econ 주거 H | 침상 문 min(H, 지은 침상) | 실제 집 침상(6 × 뼈대 × 지붕) | 추상 노후 통나무(닳은 몫 × 1.5) | 집 줄 통나무(econ 증축 · 다시 채움) | 물리 손질 통나무 · 뼈대 손질(번) | 잉여 없어 못 고친 부위-날 | 지붕 · 뼈대 가운데 | 나무꾼(끝 · 둘째 해 평균) | 나무 값(끝 · 둘째 해 평균) | 곳간 통나무 |')
out.append('|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|')
fmt = lambda v, n=0: '—' if v is None else (f'{v:,.{n}f}')
for s in SEEDS:
    o = M.get(('OFF', s))
    for tag, ko in ARMS:
        m = M.get((tag, s))
        if not m: out.append(f'| {s} · {ko} | (판 없음) |'); continue
        ratio = (m['pop'] / o['pop']) if o else None
        out.append(f"| {s} · {ko} | {m['pop']:,} · {fmt(ratio, 3)} | {m['dead']:,} | {m['empty']}{(' (' + ' · '.join(m['emptyNames']) + ')') if m['emptyNames'] else ''} | {m['houses']:,} | {fmt(m['H'])} | {fmt(m['gate'])} | {fmt(m['B'])} | {fmt(m['absLogs'])} | {fmt(m['builtLogs'])} | {fmt(m['repWood'])} · {m['frameRep']:,} | {m['noWood']:,} | {fmt(m['roofMed'], 3)} · {fmt(m['frameMed'], 3)} | {m['lj']} · {fmt(m['ljY2'], 1)} | {fmt(m['pEnd'], 3)} · {fmt(m['pY2'], 3)} | {fmt(m['wood'])} |")
out.append('')
#   마을별 최악 칸 — 끔과 견줘 끝 인구를 가장 많이 잃은 마을 셋 · 두 해 가장 낮은 인구(날 100 뒤) · 농촌9
out.append('## 마을별 최악 칸(끔과 견줘 끝 인구를 가장 많이 잃은 셋 · 날 100 뒤 가장 낮은 인구 · 농촌9)\n')
out.append('| 시드 · 팔 | 가장 많이 잃은 셋(끝 인구 끔 → 이 팔) | 가장 낮은 마을(인구 · 날) | 농촌9(끝 · 가장 낮은) |')
out.append('|---|---|---|---|')
for s in SEEDS:
    o = M.get(('OFF', s))
    for tag, ko in ARMS:
        m = M.get((tag, s))
        if not m or not o: continue
        if m.get('endPop') is None or o.get('endPop') is None: out.append(f"| {s} · {ko} | — | — | — |"); continue   # 판 파일 없음(out36.json 값만)
        diff = sorted(((m['endPop'][k] - o['endPop'][k], k) for k in m['endPop']))[:3]
        lo = min(m['minPop'].items(), key=lambda kv: kv[1][0])
        n9 = m['minPop'].get('농촌9')
        out.append(f"| {s} · {ko} | {' · '.join(f'{k} {o['endPop'][k]}→{m['endPop'][k]}' for d, k in diff)} | {lo[0]} {lo[1][0]}(날 {lo[1][1]}) | {m['endPop'].get('농촌9')} · {n9[0] if n9 else '—'}{(' (날 ' + str(n9[1]) + ')') if n9 else ''} |")
out.append('')
#   한 줄 — 카드 보고 첫 줄 칸
def rng(vals, n=0):
    vals = [v for v in vals if v is not None]
    if not vals: return '—'
    a, b = min(vals), max(vals)
    return f'{a:,.{n}f}' if abs(a - b) < 10 ** -n else f'{a:,.{n}f} ~ {b:,.{n}f}'
L2 = [M.get(('L2', s)) for s in SEEDS]; OF = [M.get(('OFF', s)) for s in SEEDS]; NU = [M.get(('NUDGE', s)) for s in SEEDS]; L1 = [M.get(('L1', s)) for s in SEEDS]
ok = all(L2) and all(OF)
if ok:
    out.append('## 한 줄 칸\n')
    out.append(f"* 추상 노후 통나무(끔): {rng([m['absLogs'] for m in OF])} → 이음줄 + 걷음: 추상 {rng([m['absLogs'] for m in L2])} · 물리 손질 {rng([m['repWood'] for m in L2])}(끔 물리 {rng([m['repWood'] for m in OF])})")
    out.append(f"* 나무꾼(둘째 해 평균) 끔 {rng([m['ljY2'] for m in OF], 1)} → L2 {rng([m['ljY2'] for m in L2], 1)} · 끝 {rng([m['lj'] for m in OF])} → {rng([m['lj'] for m in L2])}")
    out.append(f"* 나무 값(둘째 해 평균) ×{rng([b['pY2'] / a['pY2'] for a, b in zip(OF, L2)], 2)}(L2 ÷ 끔)")
    out.append(f"* 인구 끔비 L2 {', '.join(f'{b['pop'] / a['pop']:.3f}' for a, b in zip(OF, L2))} · L1 {', '.join(f'{b['pop'] / a['pop']:.3f}' for a, b in zip(OF, L1) if a and b)} · 흔들림 {', '.join(f'{b['pop'] / a['pop']:.3f}' for a, b in zip(OF, NU) if a and b)}")
    out.append(f"* 못 고친 부위-날 끔 {rng([m['noWood'] for m in OF])} → L2 {rng([m['noWood'] for m in L2])}")
    out.append(f"* 빈 마을 끔 {[m['empty'] for m in OF]} · L1 {[m['empty'] for m in L1 if m]} · L2 {[m['empty'] for m in L2]} · 흔들림 {[m['empty'] for m in NU if m]}")
    out.append(f"* 굶어 죽음 끔 {[m['dead'] for m in OF]} · L1 {[m['dead'] for m in L1 if m]} · L2 {[m['dead'] for m in L2]} · 흔들림 {[m['dead'] for m in NU if m]}")
print('\n'.join(out))
json.dump({f'{k[0]}_{k[1]}': {kk: vv for kk, vv in v.items() if kk not in ('endPop', 'minPop', 'deadV')} for k, v in M.items()}, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '표', 'out36.json'), 'w'), ensure_ascii=False, indent=1)

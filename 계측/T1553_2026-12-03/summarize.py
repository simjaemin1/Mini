#!/usr/bin/env python3
# 결과 json → 요약 표 조각(요약.md 에 붙인다) — 단위: MB = 1,048,576 · KB = 1,024 바이트 · 초
import json, os, re, sys
R = sys.argv[1] if len(sys.argv) > 1 else '/tmp/t1553-data/res'
cols = [('webkit', 'off', 'WebKit 끔'), ('webkit', 'on', 'WebKit 켬'), ('chrome', 'off', '크롬 끔'), ('chrome', 'on', '크롬 켬')]
def load(p):
    try: return json.load(open(p))
    except Exception: return None
L = {(e, a): load(f'{R}/live-{e}-{a}.json') for e, a, _ in cols}
M = {(e, a): load(f'{R}/mem-{e}-{a}.json') for e, a, _ in cols}
LG = {(e, a): load(f'{R}/lag-{e}-{a}.json') for e, a, _ in cols}
KB = lambda n: '-' if n is None else f'{n / 1024:,.0f} KB'
def row(name, f):
    return '| ' + name + ' | ' + ' | '.join(f(e, a) for e, a, _ in cols) + ' |'
def runs(e, a):
    d = L[(e, a)]; return (d or {}).get('runs', []) or []
def two(e, a, g):
    rs = runs(e, a); v = [g(r) for r in rs if not r.get('err')]
    v = [x for x in v if x is not None]
    return ' · '.join(f'{x}' for x in v) if v else '못 잼'
def rs0(e, a): return runs(e, a)[0]
out = []
out.append('| 잰 것 | ' + ' | '.join(c[2] for c in cols) + ' |')
out.append('|---|' + '---|' * 4)
out.append(row('첫 그림 ① 누름 → welcome 받음(초 · 두 판)', lambda e, a: two(e, a, lambda r: r['sec']['welcome'])))
out.append(row('〃 → 첫 그림(초)', lambda e, a: two(e, a, lambda r: r['sec']['frame1'])))
out.append(row('〃 → 입력(초)', lambda e, a: two(e, a, lambda r: r['sec']['input'])))
out.append(row('welcome 글자(KB · 두 판)', lambda e, a: two(e, a, lambda r: round(r['welcome']['chars'] / 1024))))
out.append(row('welcome 선 위 바이트(중계가 센 서버 → 클라 · 누름 + 6초 뒤 · KB)', lambda e, a: two(e, a, lambda r: round(r['welcome']['wireDownKB']))))
out.append(row('hfHit(지형 문)', lambda e, a: two(e, a, lambda r: ('hfHit' if (r.get('held') or {}).get('wel', {}).get('hfHit') else '지형 통째') if r.get('held') else None)))
def lag(e, a):
    for src in (LG[(e, a)], L[(e, a)]):
        for r in (src or {}).get('runs', []):
            t = r.get('lagText')
            if t: return re.sub(r'\s+', ' ', t.split('\n')[0])[:110]
    return '못 잼'
out.append(row('?lag=30 렉 보고 첫 줄', lag))
def walk(e, a, k):
    rs = runs(e, a)
    if not rs or not rs[0].get('walk'): return '못 잼'
    return str(rs[0]['walk'].get(k))
def net(e, a):
    rs = runs(e, a)
    if not rs or not rs[0].get('walk'): return '못 잼'
    pl = rs[0]['walk']['posLog']; (x0, y0), (x1, y1) = pl[0][1:], pl[-1][1:]
    return f'{round(((x1-x0)**2+(y1-y0)**2)**.5):,} px · {rs[0].get("walkSecReal")}초'
out.append(row('걷기 5분 — 순 거리 · 걸린 초', net))
out.append(row('〃 프레임 수 (fps)', lambda e, a: (lambda w: f"{w['frames']:,} ({w['frames']/max(1,rs0(e,a)['walkState']['sec']):.1f})" if w else '못 잼')((runs(e, a) or [{}])[0].get('walk')) if runs(e, a) else '못 잼'))
out.append(row('〃 지형 틈 = Σ(프레임 × 빈 지면 타일)', lambda e, a: walk(e, a, 'sumMiss')))
out.append(row('〃 틈이 있던 프레임 수 · 틈 구간 수', lambda e, a: (lambda w: f"{w['framesMiss']} · {w['runs']}" if w else '못 잼')((runs(e, a) or [{}])[0].get('walk')) if runs(e, a) else '못 잼'))
out.append(row('〃 가장 긴 틈(ms)', lambda e, a: (lambda w: f"{round(w['maxRunMs'])}" if w else '못 잼')((runs(e, a) or [{}])[0].get('walk')) if runs(e, a) else '못 잼'))
out.append(row('〃 한 프레임 빈 타일 최대 · 화면 타일 합', lambda e, a: (lambda w: f"{w['maxMiss']} · {w['tilesSeen']:,}" if w else '못 잼')((runs(e, a) or [{}])[0].get('walk')) if runs(e, a) else '못 잼'))
out.append(row('〃 산 굽는 중 Σ · 자연물 대기 Σ(참고)', lambda e, a: (lambda w: f"{w['sumMt']} · {w['sumNat']}" if w else '못 잼')((runs(e, a) or [{}])[0].get('walk')) if runs(e, a) else '못 잼'))
out.append(row('〃 terrain 없던 프레임', lambda e, a: walk(e, a, 'noTerr')))
out.append(row('〃 화면 안 건물 늦게 들어옴(채 · spawn 묶음 수)', lambda e, a: (lambda w: f"{w['lateBld']} · {w['bldMsgs']}" if w else '못 잼')((runs(e, a) or [{}])[0].get('walk')) if runs(e, a) else '못 잼'))
def mem(e, a):
    m = M[(e, a)]
    if not m or not m.get('pts'): return '못 잼' + (f" ({(m or {}).get('err','')[:60]})" if m and m.get('err') else '')
    p0, p1 = m['pts'][0], m['pts'][-1]
    if p0.get('heap'): return f"JS 힙 {p0['heap']['usedMB']} → {p1['heap']['usedMB']} MB"
    if p0.get('rss'): return f"WebProcess RSS {p0['rss']['web']} → {p1['rss']['web']} MB"
    return '못 잼'
out.append(row('한 시간 걷기 메모리(들어감 → 끝)', mem))
out.append(row('〃 실제 걸린 시간(초) · 끝 때 쥔 건물 수', lambda e, a: (lambda m: f"{m.get('walkSec')} · {m['pts'][-1]['blds']}" if m and m.get('pts') else '못 잼')(M[(e, a)])))
print('\n'.join(out))

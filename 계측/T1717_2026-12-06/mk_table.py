# T1717 표 — ⓕ ⓙ(/tmp/t1715) · ⓘ(/tmp/t1715) · ⓝ ⓞ ⓟ(/tmp/t1717) → /tmp/t1717/표.md
import json, os, statistics as st, collections as C
SRC = [('ⓕ', '/tmp/t1715/f', '끔'), ('ⓘ', '/tmp/t1715/i', '곡식 낱낱(①)'), ('ⓙ', '/tmp/t1715/j', '열량 하나'),
       ('ⓟ', '/tmp/t1717/p', 'ⓕ + `T1545_JOB_SCALE=1`'), ('ⓞ', '/tmp/t1717/o', 'ⓘ + `T1545_JOB_SCALE=1`'), ('ⓝ', '/tmp/t1717/n', 'ⓙ + `T1545_JOB_SCALE=1`')]
SRC = [x for x in SRC if os.path.exists(x[1] + '_raw.json')]
R = {k: json.load(open(p + '_raw.json')) for k, p, _ in SRC}
GRAIN = {'food', 'wheat', 'rice', 'barley', 'millet', 'cooked_food'}
out = []; P = out.append
def pct(a, b): return f'{100*a/b:.1f} %' if b else '—'
def qq(a, ps=(.5, .9)):
    a = sorted(x for x in a if x is not None); n = len(a)
    return ' · '.join(f'{a[min(n-1, int(p*(n-1)+.5))]:.3g}' for p in ps) if n else '—'
P('# T1717 표 — 시드 1020 × 200날 · 판틀 T1713 · T1715 그대로(`T1297_BIRTH_FOOD=1 T1306_BIRTH_GRADE=1` · `T1452_SHADOW=1`)\n')
for k, p, d in SRC: P(f'- {k} {d}')
P('\n## 표 1 — 날 200(누계는 1날부터)\n')
cols = ['인구', '출생', '굶어 죽음', '굶는 마을-날', '추운 마을-날', '집 문 막힌 마을-날', '먹을 것 문이 깎은 마을-날', '세계 곳간 날치', '짐 몫 곡식 · 나무', '나무꾼 평균 합', '집 합(날 200)', '빈 마을(날 200)']
P('| 팔 | ' + ' | '.join(cols) + ' |'); P('|---|' + '---|' * len(cols))
S = {}
for k in R:
    VD = R[k]['vd']; VX = R[k]['vx']
    by = C.defaultdict(list)
    for r in VD: by[r[1]].append(r)
    births = 0
    for rs in by.values():
        rs.sort(key=lambda r: r[0])
        for a, b in zip(rs, rs[1:]): births += max(0, b[2] - a[2] + b[5])
    last = max(r[0] for r in VD)
    rows = [r for r in VD if r[0] == last]
    pop = sum(r[2] for r in rows); empty = sum(1 for r in rows if r[2] == 0)
    dead = sum(r[4] for r in VD); stv = sum(1 for r in VD if r[2] > 0 and r[3] < r[2])
    cold = sum(1 for x in VX if len(x) > 7 and x[7] is not None and x[7] < 1)
    gate = sum(1 for x in VX if x[5] and x[5][6])
    door = sum(1 for x in VX if x[5] and x[5][9] is not None and x[5][9] < 1)
    wsd = sum(r[3] for r in rows) / max(1, pop)
    sh = C.Counter(); n = 0
    for x, u in zip(R[k]['it'], R[k]['it2']):
        if x[3]: sh['g' if x[2] in GRAIN else x[2]] += u; n += u
    lj = sum(r[12] for r in VD) / (last)
    hs = sum(x[5][14] or 0 for x in VX if x[0] == last and x[5])
    S[k] = dict(pop=pop, dead=dead, stv=stv, lj=lj, hs=hs, empty=empty, g=pct(sh['g'], n), b=births)
    P(f'| {k} | {pop:,} | {births:,} | {dead:,} | {stv:,} | {cold:,} | {gate:,} | {door:,} | {wsd:.3g} | {pct(sh["g"], n)} · {pct(sh["wood"], n)} | {lj:.0f} | {hs:,.0f} | {empty} |')
P('\n## 표 1-나 — 어촌 16곳 묶음(200날)\n')
P('| 팔 | 농부 평균 합 | 어부 평균 합 | 곡식 거둠 | 물고기 거둠 | 굶는 마을-날 | 굶어 죽음 | 끝 인구 |')
P('|---|---|---|---|---|---|---|---|')
for k in R:
    F = {i for i, nm in enumerate(R[k]['vName']) if nm.startswith('어촌')}
    VD = [r for r in R[k]['vd'] if r[1] in F]; last = max(r[0] for r in VD)
    S[k]['fa'] = sum(r[8] for r in VD) / last; S[k]['fi'] = sum(r[9] for r in VD) / last
    P(f'| {k} | {S[k]["fa"]:.0f} | {S[k]["fi"]:.0f} | {sum(r[14] for r in VD):,.0f} | {sum(r[15] for r in VD):,.0f} | {sum(1 for r in VD if r[2] > 0 and r[3] < r[2]):,} | {sum(r[4] for r in VD)} | {sum(r[2] for r in VD if r[0] == last):,} |')
P('\n## 표 2 — 고른 길 장부(피커 부름 · 전체 51 · 어촌 16)\n')
P('길: `famine` = 기근 블록 `foodOpts` 땅 식(8631) · `scale` = 값 저울 식량 일(T1545 ① · 맨 위가 식량 일) · `scaleEnd` = 값 저울 맨 끝 줄 · 없음 = 그 밖 문(석공 · 나무꾼 · 장인 목표 · 실현 배분 끝 줄 …)\n')
P('| 팔 | 부름(전체) | famine · scale · scaleEnd · 그 밖 | 어촌 부름 | 어촌 famine · scale · scaleEnd · 그 밖 | 어촌 어부 고름 | 그 가운데 상한 무는 날 | 농부→어부(어촌 · 전체) | h(값 저울이 읽은 · 가운데 · 90 %) |')
P('|---|---|---|---|---|---|---|---|---|')
for k in R:
    F = {i for i, nm in enumerate(R[k]['vName']) if nm.startswith('어촌')}
    pk = R[k]['pk']
    def paths(xs):
        if xs and len(xs[0]) <= 11: return '(길 칸 없음 — T1715 계측기 · T1715 표 1-나: 실현 배분 밖(기근 문 · 그 밖 문) 전체 ⓘ 87.0 % · ⓙ 94.2 % · 어촌 ⓘ 89.6 % · ⓙ 90.3 %)'
        c = C.Counter((x[11] if len(x) > 11 else '(칸 없음)') for x in xs)
        return f"{c.get('famine', 0):,} · {c.get('scale', 0):,} · {c.get('scaleEnd', 0):,} · {sum(v for kk, v in c.items() if kk not in ('famine', 'scale', 'scaleEnd')):,}"
    pf = [x for x in pk if x[1] in F]
    fi = [x for x in pf if x[2] == 'fisher']
    capd = sum(1 for x in fi if len(x) > 4 and x[3] is not None and x[4] is not None and x[5] > 0 and x[3] >= x[4])
    sw = R[k]['swl']
    ff = sum(1 for x in sw if x[1] in F and x[3] == 'farmer' and x[4] == 'fisher'); ffa = sum(1 for x in sw if x[3] == 'farmer' and x[4] == 'fisher')
    hs = [x[12] for x in pk if len(x) > 12 and x[12] is not None]
    S[k]['ff'] = ff; S[k]['famine'] = sum(1 for x in pk if len(x) > 11 and x[11] == 'famine'); S[k]['pk'] = len(pk)
    P(f'| {k} | {len(pk):,} | {paths(pk)} | {len(pf):,} | {paths(pf)} | {len(fi):,} | {pct(capd, len(fi))} | {ff} · {ffa} | {qq(hs)} |')
P('\n## 표 3 — 값 저울이 어부를 고른 날(어촌): 실제 한 명 더(T1715 자 — 어부 = min(S, raw + raw/n) − min(S, raw) · 농부 = 평균)\n')
P('| 팔 | 값 저울(scale · scaleEnd)이 어부를 고른 어촌 부름 | 값 표가 있는 날 | 상한 무는 날 | 실제 한 명 더는 농부가 큰 몫 |')
P('|---|---|---|---|---|')
for k in R:
    F = {i for i, nm in enumerate(R[k]['vName']) if nm.startswith('어촌')}
    pt = {(x[0], x[1]): x for x in R[k]['pt'] if x[1] in F}
    fs = [x for x in R[k]['pk'] if x[1] in F and x[2] == 'fisher' and len(x) > 11 and x[11] in ('scale', 'scaleEnd')]
    have = 0; capn = 0; fwin = 0
    for x in fs:
        y = pt.get((x[0], x[1]))
        if not y: continue
        have += 1
        cnt, o, L = y[2], y[4], y[7]; nfi = cnt[1]; raw, Sx = L[0], L[1]
        if nfi > 0 and raw and raw > 0:
            u = raw / nfi; Sv = Sx if Sx is not None else float('inf'); mr = (min(Sv, raw + u) - min(Sv, raw)) / (min(Sv, raw) / nfi)
            if Sx is not None and raw >= Sx: capn += 1
        else: mr = 1
        if (o[0] or 0) > (o[1] or 0) * mr: fwin += 1
    S[k]['fwin'] = pct(fwin, have)
    P(f'| {k} | {len(fs):,} | {have:,} | {pct(capn, have)} | {fwin:,} ({pct(fwin, have)}) |')
P('\n첫 줄용: ' + ' / '.join(f'{k} 인구 {s["pop"]:,} · 출생 {s["b"]:,} · 굶어 죽음 {s["dead"]} · 굶는 마을-날 {s["stv"]:,} · 어촌 농부 {s.get("fa",0):.0f} · 어부 {s.get("fi",0):.0f} · 곡식 짐 {s["g"]} · 기근 길 {s.get("famine",0)}/{s.get("pk",0)} · 농부→어부 {s.get("ff",0)} · 나무꾼 {s["lj"]:.0f} · 집 {s["hs"]:,.0f} · 빈 마을 {s["empty"]} · 실제는 농부 {s.get("fwin","—")}' for k, s in S.items()))
open('/tmp/t1717/표.md', 'w').write('\n'.join(out) + '\n'); print('\n'.join(out))

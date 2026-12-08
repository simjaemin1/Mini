# T1759 ③ 식량만 판(T1756 · ⓡ + `T1753_K_NOW=food`)에서 아직 굶는 마을의 날 줄 — 새 판 0 · T1756 원자료만
#   python3 lines4.py <obs.json> <이름> <season.json> > 남은마을.md
#   식량 칸(지금) = 관측 칸 `prod`(쓴 prodK = 지금 식량 일꾼 날값의 EMA 0.97)
#   날값 = (prod_t − 0.97 · prod_{t−1}) ÷ 0.03 (EMA 를 거꾸로 — 둘째 날부터 · 넷째 자리 반올림이라 ±0.01 남짓)
#   실제 흐름이 먹이는 사람 = 거둠(prodFE) + 들여옴(impFE) − 내보냄(expFE) · 7날 평균(하루 먹음 1.0)
#   들여옴 EMA = 0.99 EMA(그날 들여옴 impFE) — sim 의 `_importEMA` 와 같은 줄(첫날 0)
#   일꾼 몫 날값 = 날값 − 들여옴 EMA(지금 식량 일꾼 × base × 땅 ∧ 지속) · 일꾼 하나 = ÷ cntF(농 · 어 · 렵 + 채집 ½)
#   틈 = 식량 칸 날값 − 실제 흐름 = (일꾼 몫 날값 − 거둠) + (들여옴 EMA − 그날 들여옴 + 내보냄)
import json, sys, statistics as st, collections as C
J = json.load(open(sys.argv[1])); name = sys.argv[2]; SEA = json.load(open(sys.argv[3]))
SK = {'spring': '봄', 'summer': '여름', 'autumn': '가을', 'winter': '겨울'}
c = {x: i for i, x in enumerate(J['cols'])}
byV = C.defaultdict(list)
for r in J['rows']: byV[r[c['vi']]].append(r)
dead = C.Counter(x[1] for x in J.get('deaths', []))
g = lambda r, k: r[c[k]] if c[k] < len(r) and r[c[k]] is not None else 0
out, summ = [], []
for vi in sorted(dead):
    L = sorted(byV[vi], key=lambda r: r[c['d']])
    S = next((r[c['d']] for r in L if (r[c['starveN']] or 0) > 0), None)
    if S is None: continue
    W = [r for r in L if r[c['d']] <= S]
    ema, prev, rows = 0.0, None, []
    for r in W:
        imp, exp_, fe = g(r, 'impFE'), g(r, 'expFE'), g(r, 'prodFE')
        ema = 0.99 * ema + 0.01 * imp
        p = r[c['prod']]
        raw = p if prev is None else (p - 0.97 * prev) / 0.03
        prev = p
        N = max(1, r[c['N0']]); w = g(r, 'cntF')
        flow = fe + imp - exp_
        rows.append(dict(KltN=r[c['K']] < N, logi=g(r, 'logi'), stat=g(r, 'health') + g(r, 'happy') + g(r, 'prest'), dP=g(r, 'dP'), d=r[c['d']], N=N, prod=p, raw=raw, flow=flow, fe=fe, imp=imp, exp=exp_, ema=ema, work=raw - ema, w=w,
                         born=r[c['born']], sd=(r[c['FE']] or 0) / N, sea=SK.get(SEA[r[c['d']]] if r[c['d']] < len(SEA) else '', '?')))
    for i, x in enumerate(rows):
        a = rows[max(0, i - 6):i + 1]
        x['flow7'] = sum(y['flow'] for y in a) / len(a); x['raw7'] = sum(y['raw'] for y in a) / len(a)
        x['tW'] = sum(y['work'] - y['fe'] for y in a) / len(a); x['tI'] = sum(y['ema'] - y['imp'] + y['exp'] for y in a) / len(a)
    i1 = next((i for i in range(len(rows)) if all(y['flow7'] < y['N'] for y in rows[i:])), None)
    d1 = rows[i1]['d'] if i1 is not None else None
    born1 = sum(y['born'] for y in rows[i1:]) if i1 is not None else None
    tail = rows[i1:] if i1 is not None else rows[-30:]
    ratio = st.median(y['prod'] / y['flow7'] for y in tail if y['flow7'] > 0)
    ratioAll = st.median(y['prod'] / y['flow7'] for y in rows[7:] if y['flow7'] > 0)
    w331 = [y for y in rows if 331 <= y['d'] <= 338]
    r331 = st.median(y['prod'] / y['flow7'] for y in w331 if y['flow7'] > 0) if w331 else None
    tW = st.median(y['tW'] for y in tail); tI = st.median(y['tI'] for y in tail)
    pw = [y['work'] / y['w'] for y in tail if y['w'] > 0]; aw = [y['fe'] / y['w'] for y in tail if y['w'] > 0]
    bornAll = sum(y['born'] for y in rows); bornKlt = sum(y['born'] for y in rows if y['KltN'])
    kDay = next((y['d'] for y in rows if y['KltN'] and all(z['KltN'] for z in rows[rows.index(y):])), None)
    statSum = sum(y['stat'] for y in rows); logiSum = sum(y['logi'] for y in rows); dPSum = sum(y['dP'] for y in rows)
    summ.append(dict(bornAll=bornAll, bornKlt=bornKlt, kDay=kDay, statSum=statSum, logiSum=logiSum, dPSum=dPSum, name=J['vill'][vi], vi=vi, S=S, d1=d1, born1=born1, ratio=ratio, ratioAll=ratioAll, r331=r331, tW=tW, tI=tI,
                     pw=st.median(pw) if pw else None, aw=st.median(aw) if aw else None, dead=dead[vi], N=rows[-1]['N'], sdS=rows[-1]['sd']))
    out.append(f"\n## {J['vill'][vi]} (마을 {vi}) — 굶기 시작 날 {S} · 굶어 죽음 {dead[vi]} · 흐름 1 밑 날 {d1}\n")
    out.append('| 날 | 철 | 사람 | 식량 칸(지금) · 날값 7날 | 실제 흐름이 먹이는 사람 7날 | 칸 ÷ 흐름 | 일꾼 몫: 일꾼 하나 날값 · 실제 거둠 | 들여옴 EMA · 그날 들여옴 − 내보냄 | 틈 일꾼 항 · 들여옴 항 | 곳간 날치 | 출생 |')
    out.append('|---|---|---|---|---|---|---|---|---|---|---|')
    for i, x in enumerate(rows):
        keep = x['d'] % 15 == 0 or x['d'] in (1, d1, S) or 331 <= x['d'] <= 338 or S - x['d'] <= 10
        if not keep: continue
        f = lambda v, n=1: '—' if v is None else f'{v:.{n}f}'
        out.append(f"| {x['d']}{' ◀흐름' if x['d'] == d1 else ''}{' ◀굶음' if x['d'] == S else ''} | {x['sea']} | {x['N']} | {f(x['prod'])} · {f(x['raw7'])} | {f(x['flow7'])} | {f(x['prod'] / x['flow7'], 2) if x['flow7'] > 0 else '—'} | "
                   f"{f(x['work'] / x['w'], 2) if x['w'] > 0 else '—'} · {f(x['fe'] / x['w'], 2) if x['w'] > 0 else '—'} | {f(x['ema'], 2)} · {f(x['imp'] - x['exp'], 2)} | {f(x['tW'])} · {f(x['tI'])} | {f(x['sd'])} | {x['born']} |")
H = '| 마을 | 굶기 시작 | 흐름 1 밑 날 | 칸 ÷ 흐름(흐름 1 밑 뒤 가운데) | 칸 ÷ 흐름(날 8 ~ 굶기) | 날 331 ~ 338 칸 ÷ 흐름 | 틈 일꾼 항 · 들여옴 항(사람 · 흐름 1 밑 뒤 가운데) | 일꾼 하나 날값 · 실제 거둠 | 흐름 1 밑 뒤 출생 | 굶기 시작 날 사람 · 곳간 날치 | 굶어 죽음 |'
top = [f'# {name} — 식량만 판의 남은 굶는 마을', '', H, '|' + '---|' * 11]
f = lambda v, n=2: '—' if v is None else f'{v:.{n}f}'
for s in summ:
    top.append(f"| {s['name']} | {s['S']} | {s['d1']} | {f(s['ratio'])} | {f(s['ratioAll'])} | {f(s['r331'])} | {f(s['tW'], 1)} · {f(s['tI'], 1)} | {f(s['pw'])} · {f(s['aw'])} | {s['born1']} | {s['N']} · {f(s['sdS'], 1)} | {s['dead']} |")
top += ['', '| 마을 | K < 사람 이 굶기까지 이어진 첫 날 | 굶기까지 출생 · 그 가운데 K < 사람 날 출생 | Σ 로지스틱 항 · Σ 건강 + 행복 + 위신 항 · Σ dP(사람) |', '|---|---|---|---|']
for s in summ: top.append(f"| {s['name']} | {s['kDay']} | {s['bornAll']} · {s['bornKlt']} | {s['logiSum']:.1f} · {s['statSum']:.1f} · {s['dPSum']:.1f} |")
json.dump(summ, open(sys.argv[1].replace('.obs.json', '.lines4.json').replace('/tmp/t1756/', '/tmp/t1759/') + ('' if '/tmp/t1756/' in sys.argv[1] else ''), 'w'), ensure_ascii=False)
print('\n'.join(top + [''] + out))

# T1763 ① 그림자 정적 표 — 그림자 판(T1753_K_NOW=shadow · 세계 무변) → 식량 칸 세 읽기(만충 prodFull / 지금 prodNow / 한 사람 더 prodMarg · 다 날값 · 들여옴 포함)
#   python3 shadow.py <이름>=<obs.json> … > 그림자.md
#   다시 셈한 K(읽기 x) = min(쓴 자리 K, x, 쓴 땔감 K) — 자리 · 땔감은 그날 쓴 값(EMA · 이 판들에 날값 칸이 없음 — T1756 은 날값을 썼다)
#   막았을 출생 = 그날 다시 셈한 K < 그날 앞 사람인 날의 출생
#   굶은 마을 = 그 판에서 굶어 죽은 사람이 난 마을 · "흐름 1 밑 뒤" = 1인 순 흐름 7날 평균이 1 밑으로 내려가 굶기 시작까지 안 오른 첫 날부터 굶기 시작까지
#   안 굶은 마을 = 굶어 죽음 0 인 마을의 해 1(날 ≤ 365) 출생
import json, sys, statistics as st, collections as C
KIND = lambda n: next((k for k in ('농촌', '어촌', '임업', '광산') if n.startswith(k)), '그 밖')
RD = [('full', 'prodFull', '만충'), ('now', 'prodNow', '지금'), ('marg', 'prodMarg', '한 사람 더')]
H1 = '| 판 | 굶은 마을 · 흐름 1 밑 뒤 출생 | 막았을 몫 % 만충 · 지금 · 한 사람 더 | 안 굶은 마을 해 1 출생 | 막았을 몫 % 만충 · 지금 · 한 사람 더 | 한 사람 더 = 지금 인 마을-날 % | 빈 식량 자리 가운데 · 한 사람 더의 몫(식량 칸 자 · 실제 거둠 자) 가운데 |'
H2 = '| 판 | 갈래 | 한 사람 더 = 지금 마을-날 % | 한 사람 더 ÷ 지금 가운데 | 한 사람 더의 몫 식량 칸 자 · 실제 거둠 자 가운데 | 안 굶은 마을 해 1 출생 막았을 몫 % 지금 · 한 사람 더 |'
r1, r2, res = [H1, '|' + '---|' * 7], [H2, '|' + '---|' * 6], {}
for a in sys.argv[1:]:
    name, f = a.split('=', 1); J = json.load(open(f)); c = {x: i for i, x in enumerate(J['cols'])}
    g = lambda r, k: r[c[k]] if c[k] < len(r) else None
    dead = {x[1] for x in J.get('deaths', [])}
    byV = C.defaultdict(list)
    for r in J['rows']: byV[r[c['vi']]].append(r)
    Kr = lambda r, k: min(x for x in (r[c['slot']], g(r, k), r[c['fuel']]) if x is not None)
    sb = C.Counter(); sbt = 0; nb = C.Counter(); nbt = 0; same = tot = 0; free = []; d1 = []; act = []
    KS = C.Counter(); KT = C.Counter(); KR = C.defaultdict(list); KD1 = C.defaultdict(list); KA = C.defaultdict(list); KNB = C.Counter(); KNBT = C.Counter(); KNBn = C.Counter(); KNBm = C.Counter()
    for vi, L in byV.items():
        L.sort(key=lambda r: r[c['d']]); kd = KIND(J['vill'][vi])
        for r in L:
            if r[c['N0']] <= 0 or g(r, 'prodMarg') is None: continue
            tot += 1; KT[kd] += 1; s = abs(g(r, 'prodMarg') - g(r, 'prodNow')) < 1e-6; same += s; KS[kd] += s
            if g(r, 'prodNow') > 0: KR[kd].append(g(r, 'prodMarg') / g(r, 'prodNow'))
            free.append(g(r, 'freeF') or 0)
            if (g(r, 'freeF') or 0) > 0:
                d1.append(g(r, 'd1')); KD1[kd].append(g(r, 'd1'))
                if (r[c['cntF']] or 0) > 0: a_ = (g(r, 'prodFE') or 0) / r[c['cntF']]; act.append(a_); KA[kd].append(a_)
        if vi in dead:
            S = next((r[c['d']] for r in L if (r[c['starveN']] or 0) > 0), None)
            if S is None: continue
            W = [r for r in L if r[c['d']] <= S]
            pf = [((g(r, 'prodFE') or 0) + (g(r, 'impFE') or 0) - (g(r, 'expFE') or 0)) / max(1, r[c['N0']]) for r in W]
            m7 = [sum(pf[max(0, i - 6):i + 1]) / len(pf[max(0, i - 6):i + 1]) for i in range(len(pf))]
            i1 = next((i for i in range(len(W)) if all(x < 1 for x in m7[i:])), len(W))
            for r in W[i1:]:
                b = r[c['born']] or 0; sbt += b
                if g(r, 'prodMarg') is None: continue
                for k, col, _ in RD: sb[k] += b * (Kr(r, col) < r[c['N0']])
        else:
            for r in L:
                if r[c['d']] > 365 or r[c['N0']] <= 0 or g(r, 'prodMarg') is None: continue
                b = r[c['born']] or 0; nbt += b; KNBT[kd] += b
                for k, col, _ in RD: nb[k] += b * (Kr(r, col) < r[c['N0']])
                KNBn[kd] += b * (Kr(r, 'prodNow') < r[c['N0']]); KNBm[kd] += b * (Kr(r, 'prodMarg') < r[c['N0']])
    pc = lambda x, y: f'{100 * x / y:.1f}' if y else '—'
    md = lambda a: f'{st.median(a):.2f}' if a else '—'
    res[name] = dict(sbt=sbt, sb=dict(sb), nbt=nbt, nb=dict(nb), same=same, tot=tot)
    r1.append(f"| {name} | {sbt:,} | {' · '.join(pc(sb[k], sbt) for k, _, _ in RD)} | {nbt:,} | {' · '.join(pc(nb[k], nbt) for k, _, _ in RD)} | {pc(same, tot)} | {md(free)} · {md(d1)} · {md(act)} |")
    for kd in ('농촌', '어촌', '임업', '광산'):
        if KT[kd]: r2.append(f"| {name} | {kd} | {pc(KS[kd], KT[kd])} | {md(KR[kd])} | {md(KD1[kd])} · {md(KA[kd])} | {pc(KNBn[kd], KNBT[kd])} · {pc(KNBm[kd], KNBT[kd])} |")
json.dump(res, open('/tmp/t1763/shadow.json', 'w'), ensure_ascii=False)
print('\n'.join(['## 식량 칸 세 읽기 — 막았을 출생', ''] + r1 + ['', '## 마을 갈래', ''] + r2))

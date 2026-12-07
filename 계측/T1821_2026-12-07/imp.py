# T1821 표 다(T1817 imp.py · 팔 셋 · 마을 = 바탕 · Bi0 두 팔 합집합 = T1817 그 마을들) — 사 와서 먹고사는 마을(뜬 뒤 첫 100날 들여옴 ÷ 먹은 것 > 0.5) · python3 -I imp.py /tmp/t1817r
#   마을 = 두 팔 어느 쪽에서든 기준을 넘은 마을(합집합) — 두 팔에 같은 마을을 나란히 · 기준 값 칸은 그 팔의 값
#   먹은 것 = 사람 × 하루치 − 못 먹은 식량(Σ p._fdS) · 들여옴 = impFE(그날 늘어난 foodImported · 식량 환산)
import json, sys, collections as C, statistics as ST
D = sys.argv[1]; ARMS = (('base', 'Ⓑ + ⓚ₂ 바탕'), ('bi0', 'Bi0 + ⓚ₂'), ('ga', '㉮ Bi0+share'))
med = lambda xs: ST.median(xs) if xs else float('nan')
for k in ('s', 'b'):
    for s in ('1020', '505'):
        print(f'\n### {k} {s}\n\n| 팔 | 마을 | 들여옴 ÷ 먹은 것(첫 100날) | 사람 처음 → 끝 | 굶어 죽음 | 떠남 | 닿음 | 출생 | 들여옴 합(하루치) | 곳간 날치 가운데 | 하루 떠남 몫 가운데 · 최대(떠난 날만) |\n|---|---|---|---|---|---|---|---|---|---|---|')
        world = []; UNION = set()
        for a, nm in ARMS[:2]:
            J = json.load(open(f'{D}/{k}-{a}-{s}.obs.json')); c = {x: i for i, x in enumerate(J['cols'])}; d0 = min(r[c['d']] for r in J['rows']); acc = C.defaultdict(lambda: [0, 0])
            for r in J['rows']:
                if r[c['d']] < d0 + 100: acc[r[c['vi']]][0] += r[c['impFE']] or 0; acc[r[c['vi']]][1] += max(0, r[c['N1']] * r[c['U']] - (r[c['fdS']] or 0))
            UNION |= {v for v, (i, e) in acc.items() if e > 0 and i / e > 0.5}
        for a, nm in ARMS:
            J = json.load(open(f'{D}/{k}-{a}-{s}.obs.json')); c = {x: i for i, x in enumerate(J['cols'])}
            rows = C.defaultdict(dict)
            for r in J['rows']: rows[r[c['vi']]][r[c['d']]] = r
            d0 = min(r[c['d']] for r in J['rows']); d1 = max(r[c['d']] for r in J['rows'])
            dv = C.Counter(x[1] for x in J['deaths']); GD = {}
            sel = []
            for v, R in rows.items():
                imp = eat = 0
                for d in range(d0, d0 + 100):
                    r = R.get(d)
                    if not r: continue
                    U = r[c['U']]; imp += (r[c['impFE']] or 0); eat += max(0, r[c['N1']] * U - (r[c['fdS']] or 0))
                if v in UNION: sel.append((v, imp / eat if eat > 0 else float('nan')))
            Np0 = Np1 = 0
            for v, x in sorted(sel, key=lambda t: -t[1]):
                R = rows[v]; ds = sorted(R); U = R[ds[0]][c['U']]
                out = sum(R[d][c['walkOut']] or 0 for d in ds); inn = sum(R[d][c['walkIn']] or 0 for d in ds); born = sum(R[d][c['born']] or 0 for d in ds)
                imp = sum((R[d][c['impFE']] or 0) for d in ds) / U
                gd = med([R[d][c['FE']] / max(1, R[d][c['N1']] * U) for d in ds if R[d][c['N1']] > 0])
                sh = [(R[d][c['walkOut']] or 0) / max(1, R[d][c['N0']]) for d in ds if (R[d][c['walkOut']] or 0) > 0]
                n0, n1 = R[ds[0]][c['N0']], R[ds[-1]][c['N1']]; Np0 += n0; Np1 += n1
                print(f"| {nm} | {J['vill'][v]} | {x:.2f} | {n0} → {n1} | {dv[v]} | {out} | {inn} | {born} | {imp:,.0f} | {gd:.1f} | {100 * med(sh):.0f} · {100 * max(sh) if sh else 0:.0f} % |")
            # 그 마을들에서 떠난 사람이 간 곳의 곳간 날치(떠난 날)
            S = {v for v, _ in sel}; dg = []
            for L in J.get('leavers', []):
                if L[1] in S:
                    r = rows[L[2]].get(L[0])
                    if r and r[c['N1']] > 0: dg.append(r[c['FE']] / max(1, r[c['N1']] * r[c['U']]))
            world.append(f"{nm}: 마을 {len(sel)} · 사람 {Np0:,} → {Np1:,} · 떠난 사람이 간 곳 곳간 날치 가운데 {med(dg):.1f}({len(dg):,}명)")
        print('\n세계 줄 — ' + ' / '.join(world))

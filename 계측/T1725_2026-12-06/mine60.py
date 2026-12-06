# T1725 덧붙임 ③ — 켬 판에서 빈 마을의 비기 전 60날(10날 묶음) · 끔 판 같은 마을 같은 날과 나란히. 식 없음.
# 칸: 인구(묶음 끝) · 곳간 날치 평균 · 먹을 것 거둠(묶음 합 · 식량 환산) · 먹은 양 · 모자란 끼니 · 남은 셈(곳간 변화 − 거둠 + 먹은 양 = 들여옴 − 내보냄 − 썩음) · 직업(농 · 어 · 사냥 · 채집 · 나무 · 광부 · 그 밖)
import json, sys
D = '/tmp/t1725'
PAIRS = [('ⓠ', 'q', 'ⓕ', 'f'), ('ⓡ', 'r', 'ⓝ', 'n')]
out = []; P = out.append
def load(f):
    for d in (D, '/tmp/t1720'):
        try: return json.load(open(f'{d}/{f}_raw.json'))
        except FileNotFoundError: pass
for on, fo, off, ff in PAIRS:
    A = load(fo); B = load(ff)
    W = A['wl']
    empty = sorted({(r[0], A['vName'][r[1]]) for r in W if r[2] == 0})
    first = {}
    for d, v in empty: first.setdefault(v, d)
    if not first: P(f'\n### {on} — 빈 마을 없음'); continue
    for v, d0 in first.items():
        P(f'\n### {on} {v} — 처음 빈 날 {d0} · 끔 판 {off} 같은 마을 같은 날과 나란히\n')
        P('| 팔 | 묶음(앞 날) | 인구 | 곳간 날치 | 거둠 | 먹은 양 | 모자란 끼니 | 남은 셈(들여옴 − 내보냄 − 썩음) | 농 · 어 · 사냥 · 채집 · 나무 · 광부 · 그 밖 | 굶어 죽음(누계) |')
        P('|---|---|---|---|---|---|---|---|---|---|')
        for tag, R in ((on, A), (off, B)):
            vi = R['vName'].index(v)
            vd = {r[0]: r for r in R['vd'] if r[1] == vi}
            wl = {r[0]: r for r in R['wl'] if r[1] == vi}
            for b in range(6, 0, -1):
                lo, hi = d0 - b * 10, d0 - (b - 1) * 10 - 1
                rs = [vd[d] for d in range(lo, hi + 1) if d in vd]
                if not rs: continue
                prod = sum(r[14] + r[15] + r[16] + r[17] for r in rs); ate = sum(r[6] - r[7] for r in rs); gap = sum(r[7] for r in rs)
                pre = vd.get(lo - 1); dfe = rs[-1][3] - (pre[3] if pre else rs[0][3])
                resid = dfe - prod + ate
                sd = [r[3] / r[2] for r in rs if r[2] > 0]
                last = rs[-1]; N = last[2]; jobs = last[8:14]; oth = N - sum(jobs)
                fd = wl[hi][15] if hi in wl else '—'
                P(f'| {tag} | {hi - d0}..{lo - d0} | {N} | {sum(sd)/len(sd) if sd else 0:.1f} | {prod:.0f} | {ate:.0f} | {gap:.0f} | {resid:.0f} | {" · ".join(str(x) for x in jobs)} · {oth} | {fd} |')
open(f'{D}/빈마을60.md', 'w').write('\n'.join(out) + '\n')
print('\n'.join(out))

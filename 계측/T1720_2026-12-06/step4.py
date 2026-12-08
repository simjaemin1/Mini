# T1720 할 일 4 — ⓝ 에서 날 175 뒤 처음 굶은 마을의 그 앞 60날(출생 문 앞 dP · 집 문 · T1297/T1306 몫 · 곳간 날치 · 문 날 수 · 실제 출생). 식 없음.
import json, sys, subprocess, collections as C
D = sys.argv[1] if len(sys.argv) > 1 else '/tmp/t1720'
K = sys.argv[2] if len(sys.argv) > 2 else 'n'
R = json.load(open(f'{D}/{K}_raw.json'))
need = json.loads(subprocess.check_output(['node', '-e', "const m=require('./sim/economy-sim.js'); console.log(JSON.stringify(Array.from({length:402},(_, d)=>m.t1297NeedDays(d))))"], stderr=subprocess.DEVNULL).decode().strip().splitlines()[-1])
I = {n: i for i, n in enumerate('d vi N felled fuelWood houseWood consWood subsDraw decay ship stock births birthsLJ emigTot deadTot fdDeadTot housing cold fuelCov gated t1306R lj fuelNeed natDeadTot dP t1297Gate crewWood'.split())}
fe = {(r[0], r[1]): r[3] for r in R['vd']}
W = {(r[0], r[1]): r for r in R['wl']}
first = {}
for r in sorted(R['vd'], key=lambda r: r[0]):
    if r[2] > 0 and r[3] < r[2] and r[1] not in first: first[r[1]] = r[0]
late = sorted((d, v) for v, d in first.items() if d > 175)
out = []; P = out.append
P(f'## 할 일 4 — {K} 날 175 뒤 처음 굶은 마을 {len(late)}곳(처음 굶은 날 = 곳간 식량 환산 < 인구)\n')
P('칸(10날 묶음 · 처음 굶은 날 앞 60 ~ 1날): 곳간 날치(곳간 ÷ 인구) 평균 · 문 날 수(`t1297NeedDays`) · 집 문 막힌 날 · 먹을 것 문이 깎은 날(`_t1306R` < 1) · 그 몫 평균 · 문 앞 dP 합(= 문 뒤 dP ÷ 몫 · 몫 0 이면 —) · 문 뒤 dP 합 · 실제 출생 · 인구 − 집(끝날) · 인구(끝날)\n')
P('| 마을 · 처음 굶은 날 | 묶음(앞 날) | 곳간 날치 | 문 날 수 | 집 문 | 깎은 날 | 몫 평균 | 문 앞 dP | 문 뒤 dP | 출생 | 인구 − 집 | 인구 |')
P('|---|---|---|---|---|---|---|---|---|---|---|---|')
AG = C.defaultdict(lambda: C.Counter())
for d0, v in late:
    name = R['vName'][v]
    for b in range(6, 0, -1):
        lo, hi = d0 - b * 10, d0 - (b - 1) * 10 - 1
        rs = [W[(d, v)] for d in range(lo, hi + 1) if (d, v) in W]
        if not rs: continue
        sd = [fe[(r[0], v)] / r[2] for r in rs if r[2] > 0 and (r[0], v) in fe]
        g = sum(1 for r in rs if r[I['gated']]); cut = [r for r in rs if r[I['t1306R']] is not None and r[I['t1306R']] < 1]
        mr = sum(r[I['t1306R']] for r in cut) / len(cut) if cut else None
        pre = 0; preOk = True
        for r in rs:
            dp, rr = r[I['dP']] or 0, r[I['t1306R']]
            if rr is None or rr >= 1: pre += dp
            elif rr > 0: pre += dp / rr
            else: preOk = False
        post = sum(r[I['dP']] or 0 for r in rs); bn = sum(r[I['births']] for r in rs)
        last = rs[-1]
        nd = sum(need[r[0]] for r in rs) / len(rs)
        P(f'| {name} · {d0} | {hi - d0}..{lo - d0} | {sum(sd)/len(sd) if sd else 0:.1f} | {nd:.0f} | {g} | {len(cut)} | {"—" if mr is None else f"{mr:.2f}"} | {pre:.2f}{"" if preOk else "+"} | {post:.2f} | {bn} | {last[2] - (last[I["housing"]] or 0):.0f} | {last[2]} |')
        a = AG[b]; a['n'] += len(rs); a['g'] += g; a['cut'] += len(cut); a['pre'] += pre; a['post'] += post; a['bn'] += bn; a['sd'] += sum(sd)
P('\n합(마을 모두):\n')
P('| 묶음 | 마을-날 | 곳간 날치 평균 | 집 문 | 깎은 날 | 문 앞 dP | 문 뒤 dP | 출생 |')
P('|---|---|---|---|---|---|---|---|')
for b in range(6, 0, -1):
    a = AG[b]
    if a['n']: P(f'| 앞 {b*10}..{(b-1)*10+1} | {a["n"]} | {a["sd"]/a["n"]:.1f} | {a["g"]} | {a["cut"]} | {a["pre"]:.1f} | {a["post"]:.1f} | {a["bn"]} |')
open(f'{D}/할일4_{K}.md', 'w').write('\n'.join(out) + '\n')
print('\n'.join(out))

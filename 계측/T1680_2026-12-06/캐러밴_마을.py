#!/usr/bin/env python3
# (계측 · 제품 0) T1680 할 일 2 — 시드 7 캐러밴: 마을별 닿은 짐 끔 ↔ 권고 · 빈 마을 · 길목(도적단 key/near)
import json, os, sys
D = os.path.dirname(os.path.abspath(__file__)); RUNS = os.path.join(D, '..', 'T1622_2026-12-04', '판', 'runs')
def load(sd, a):
    t = f'B_{a}_{sd}'; p = os.path.join(RUNS, t)
    j = json.load(open(os.path.join(p, f'{t}-{sd}.json.t1404.json'), encoding='utf-8')); r = json.load(open(os.path.join(p, f'{t}-{sd}.json'), encoding='utf-8'))
    ix = {k: i for i, k in enumerate(j['vcols'])}; names = j['names']; V = {n: dict.fromkeys(['sent','raided','killed','lost','foodImp','lootN','lootFood','car','esc'], 0) for n in names}
    for row in j['vm']:
        n = names[row[ix['v']]]
        for k in V[n]: V[n][k] += row[ix[k]] or 0
    ed = {names[i]: x for i, x in enumerate(r['emptyDay']) if x}
    return j, r, V, ed
def main(sd=7):
    off, rec = load(sd, 'off'), load(sd, 'rec'); Vo, Vr = off[2], rec[2]
    tot = lambda V, k: sum(v[k] for v in V.values())
    L = []
    L.append(f'### 시드 {sd} 마을별 닿은 짐(식량) — 끔 → 권고 (`vm` 월 줄 합)')
    L.append(f"합: 닿은 짐 {tot(Vo,'foodImp'):.0f} → {tot(Vr,'foodImp'):.0f} (Δ {tot(Vr,'foodImp')-tot(Vo,'foodImp'):.0f}) · 보낸 캐러밴 {tot(Vo,'sent')} → {tot(Vr,'sent')} · 털린 캐러밴(raided) {tot(Vo,'raided')} → {tot(Vr,'raided')} · 잃은 짐(lost) {tot(Vo,'lost'):.0f} → {tot(Vr,'lost'):.0f} · 도적 약탈 건(lootN) {tot(Vo,'lootN')} → {tot(Vr,'lootN')}")
    emo, emr = off[3], rec[3]
    L.append(''); L.append('| 마을 | 빈 날 끔 · 권고 | 닿은 짐 끔 | 권고 | Δ | 보낸 끔 → 권고 | 털림 끔 → 권고 | 잃은 짐 끔 → 권고 |'); L.append('|---|---|---|---|---|---|---|---|')
    rows = []
    for n in Vo:
        d = Vr[n]['foodImp'] - Vo[n]['foodImp']; rows.append((d, n))
    rows.sort()
    for d, n in rows[:12] + rows[-3:]:
        L.append(f"| {n} | {emo.get(n,'-')} · {emr.get(n,'-')} | {Vo[n]['foodImp']:.0f} | {Vr[n]['foodImp']:.0f} | {d:+.0f} | {Vo[n]['sent']} → {Vr[n]['sent']} | {Vo[n]['raided']} → {Vr[n]['raided']} | {Vo[n]['lost']:.0f} → {Vr[n]['lost']:.0f} |")
    D_all = tot(Vr,'foodImp') - tot(Vo,'foodImp')
    em = set(emr); emo_s = set(emo)
    dem = sum(Vr[n]['foodImp'] - Vo[n]['foodImp'] for n in em)
    L.append(''); L.append(f"권고 빈 마을 {len(em)}곳({', '.join(sorted(em))}): 닿은 짐 Δ 합 {dem:.0f} = 전체 Δ {D_all:.0f} 의 {100*dem/D_all:.0f} % · 끔 빈 마을 {len(emo_s)}곳({', '.join(sorted(emo_s))}) · 둘 다 빈 {sorted(em & emo_s)}")
    L.append(f"권고에서만 빈 마을 {sorted(em - emo_s)} · 닿은 짐 Δ 합 {sum(Vr[n]['foodImp'] - Vo[n]['foodImp'] for n in em - emo_s):.0f}")
    # 하위 N 마을 Δ 몫
    cum = 0; s = []
    for d, n in rows:
        cum += d
        s.append((n, d))
    for k in (1, 3, 5, 10):
        L.append(f"Δ 가장 큰 {k} 마을 몫: {sum(d for d,_ in rows[:k]):.0f} ({100*sum(d for d,_ in rows[:k])/D_all:.0f} %) — {', '.join(n for _,n in rows[:k])}")
    # 도적단(길목)
    L.append(''); L.append('### 도적단 소굴 근처 마을(`gangs[].near`) — 단 수 · 약탈 건 합(끝까지 기록된 단 전부)')
    for nm, J in (('끔', off[0]), ('권고', rec[0])):
        by = {}
        for g in J['gangs']:
            b = by.setdefault(g['near'], [0, 0, 0]); b[0] += 1; b[1] += g['lootN']; b[2] += (g['last'] - g['first'] + 1)
        L.append(f"* {nm}: " + ' · '.join(f"{k} 단 {v[0]} · 약탈 {v[1]} · 단 살아 있던 날 합 {v[2]}" for k, v in sorted(by.items())))
    L.append(''); L.append('* 길목 key(`농촌13|농촌6` 꼴 · `t1404.gangs`)는 끝 날 살아 있던 단만 남는다: 끔 ' + str([(g['id'], g['key']) for g in off[0]['t1404']['gangs']]) + ' · 권고 ' + str([(g['id'], g['key']) for g in rec[0]['t1404']['gangs']]))
    for nm, J in (('끔', off[0]), ('권고', rec[0])): L.append(f"* t1431(길 위 만남) {nm}: " + json.dumps(J['t1431']['st'], ensure_ascii=False))
    open(os.path.join(D, f'캐러밴_마을_{sd}.md'), 'w', encoding='utf-8').write('\n'.join(L) + '\n'); print('\n'.join(L))
main(int(sys.argv[1]) if len(sys.argv) > 1 else 7)

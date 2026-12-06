# T1735 나무 · 곳간 칸(탐침 원자료 /tmp/t1735/<팔>-<시드>.raw.json) — 켠 뒤 365날(801 ~ 1165) · 그 뒤 435날(1166 ~ 1600)
# 굶어 죽음 · 굶는 사람 자 · 묶은 장치 · 첫 30날 출생은 S9 표 기계(t1733-table.js · 관측기 원자료)에서 — 이 파일은 그 곁 칸만.
import json, sys, collections as C
D = sys.argv[1] if len(sys.argv) > 1 else '/tmp/t1735'
I = {n: i for i, n in enumerate('d vi N felled fuelWood houseWood consWood subsDraw decay ship stock births birthsLJ emigTot deadTot fdDeadTot housing cold fuelCov gated t1306R lj fuelNeed natDeadTot dP t1297Gate crewWood woodTerms'.split())}
def q(a, p):
    a = sorted(x for x in a if x is not None); n = len(a)
    return a[min(n - 1, int(p * (n - 1) + .5))] if n else None
WIN = [('켠 뒤 365날', 801, 1165), ('그 뒤 435날', 1166, 1600)]
res = {}
for seed in sys.argv[2].split(','):
  for arm in 'fnqr':
    try: R = json.load(open(f'{D}/{arm}-{seed}.raw.json'))
    except Exception: continue
    W = R['wl']; fe = {(r[0], r[1]): r[3] for r in R['vd']}; PK = [x for x in R['pk'] if x[2] == 'lumberjack']
    for name, lo, hi in WIN:
        xs = [r for r in W if lo <= r[0] <= hi]
        if not xs: continue
        last = max(r[0] for r in xs); end = [r for r in xs if r[0] == last]
        live = [r for r in xs if r[2] > 0]
        s = {c: sum((r[I[c]] or 0) for r in xs) for c in ('felled', 'fuelWood', 'fuelNeed', 'births', 'birthsLJ')}
        pr = [r[I['woodTerms']][7] for r in live if isinstance(r[I['woodTerms']], list)]
        lj = [x for x in PK if lo <= x[0] <= hi]
        res[f'{arm}|{seed}|{lo}'] = o = dict(
          끝날=last, 사람=sum(r[2] for r in end), 굶는S5=sum(1 for r in live if fe.get((r[0], r[1]), 1e9) < r[2]),
          땔감모자란=sum(1 for r in live if r[I['fuelCov']] is not None and r[I['fuelCov']] < 1),
          추위=sum(1 for r in live if (r[I['cold']] or 0) > 0), 집문=sum(1 for r in live if r[I['gated']]),
          벰=s['felled'], 충당=100 * s['fuelWood'] / s['fuelNeed'] if s['fuelNeed'] else None,
          값=q(pr, .5), 나무꾼끝=sum(r[I['lj']] for r in end), 고름출생=sum(1 for x in lj if x[16]), 고름전환=sum(1 for x in lj if not x[16]),
          출생나무꾼=s['birthsLJ'], 집=sum(r[I['housing']] or 0 for r in end), 빈마을=sum(1 for r in end if r[2] == 0),
          빈마을이름=[R['vName'][r[1]] if 'vName' in R else r[1] for r in end if r[2] == 0])
json.dump(res, open(f'{D}/mk1735.json', 'w'), ensure_ascii=False, indent=0)
H = ['팔 · 시드 · 창', '끝 사람', '굶는 마을-날(곳간 < 인구)', '땔감 모자란 마을-날', '추위 > 0 마을-날', '집 문 막힌 마을-날', '벰', '땔감 충당 %', '나무 값 ÷ 바탕 가운데', '나무꾼(창 끝)', '나무꾼 고름 출생 배정 / 전환', '집(창 끝)', '빈 마을']
print('| ' + ' | '.join(H) + ' |'); print('|' + '---|' * len(H))
for k, o in res.items():
    arm, seed, lo = k.split('|')
    print(f"| {'ⓕⓝⓠⓡ'['fnqr'.index(arm)]} {seed} {lo}~{o['끝날']} | {o['사람']:,} | {o['굶는S5']:,} | {o['땔감모자란']:,} | {o['추위']:,} | {o['집문']:,} | {o['벰']:,.0f} | {o['충당']:.1f} | {o['값']:.3g} | {o['나무꾼끝']} | {o['고름출생']:,} / {o['고름전환']:,} | {o['집']:,.0f} | {o['빈마을']}{(' ' + ','.join(map(str, o['빈마을이름']))) if o['빈마을'] else ''} |")

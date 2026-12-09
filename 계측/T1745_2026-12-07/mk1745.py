# T1745 표 — 관측기 원자료(/tmp/t1745/<팔>-<흔듦>-<시드>.obs.json) + S9 표 기계 요약(해 1 묶은 장치 · T1733_SUM) → 표
#   python3 mk1745.py <폴더> <요약.json>
import json, sys, collections as C
D, SUMF = sys.argv[1], sys.argv[2]
SUM = json.load(open(SUMF))
KN = [('base', '바탕(8명 · 55날치 · r 0.04)'), ('r02', 'r 0.02'), ('r01', 'r 0.01'), ('r005', 'r 0.005'), ('sh', '부팅 곳간 반(27.5날치)'), ('s2', '부팅 곳간 두 배(110날치)'), ('p40', '부팅 사람 40'), ('pbig', '부팅 사람 뜬 크기(133 · 126)')]
DEV = ['집 문', 'K:자리', 'K:생산', 'K:땔감', '먹을 것 문', '그 밖']
res = {}
H = ['팔 · 흔듦 · 시드', '사람 날 30 · 90 · 365 · 730 · 800', '굶어 죽음 해 1 / 해 2 / 그 뒤', '굶음 시작 날(굶는 사람 · 굶어 죽음)', '굶어 죽은 마을', '죽은 사람 부팅 / 해 1 출생 / 그 뒤', '해 1 묶은 장치 %(' + ' · '.join(DEV) + ')', '곳간 날치 날 90 · 180 · 365', '땔감 모자란 마을-날 해 1 / 800날', '빈 마을(날 800)']
out = ['| ' + ' | '.join(H) + ' |', '|' + '---|' * len(H)]
for arm in 'rf':
  for k, kd in KN:
    for s in ('1020', '7'):
      n = f'{arm}-{k}-{s}'
      try: J = json.load(open(f'{D}/{n}.obs.json'))
      except Exception: continue
      c = {x: i for i, x in enumerate(J['cols'])}
      N = C.Counter(); FE = C.Counter(); last = {}; firstSv = None; fuelY = fuelA = 0
      for r in J['rows']:
        d = r[c['d']]; N[d] += r[c['N1']]; FE[d] += r[c['FE']] or 0; last[r[c['vi']]] = (d, r[c['N1']])
        if (r[c['starveN']] or 0) > 0 and (firstSv is None or d < firstSv): firstSv = d
        fc = r[c['fuelCov']] if 'fuelCov' in c and len(r) > c['fuelCov'] else None
        if r[c['N0']] > 0 and fc is not None and fc == fc and fc < 1: fuelA += 1; fuelY += d <= 365
      De = J.get('deaths', [])
      y1 = sum(1 for x in De if x[0] <= 365); y2 = sum(1 for x in De if 366 <= x[0] <= 730); y3 = len(De) - y1 - y2
      fd = min((x[0] for x in De), default=None)
      bt = (sum(1 for x in De if x[2] < 0), sum(1 for x in De if 0 <= x[2] <= 365), sum(1 for x in De if x[2] > 365))
      vd = len({x[1] for x in De})
      lastD = max(N); pop = [N.get(d) for d in (30, 90, 365, 730, lastD)]
      fdays = [FE[d] / N[d] if N.get(d) else None for d in (90, 180, 365)]
      Y = SUM.get(n, {}).get('Y', {}); dv = Y.get('dev', {}); cut = Y.get('cut', 0) or 1
      empty = sum(1 for v, (d, x) in last.items() if x == 0)
      res[n] = dict(pop=pop, y1=y1, y2=y2, y3=y3, firstSv=firstSv, firstDead=fd, vd=vd, bt=bt, dev={x: round(100 * dv.get(x, 0) / cut, 1) for x in DEV}, fdays=fdays, fuelY=fuelY, fuelA=fuelA, empty=empty, lastD=lastD)
      o = res[n]
      out.append(f"| {'ⓡ' if arm == 'r' else 'ⓕ'} {kd} {s} | {' · '.join(f'{x:,}' if x is not None else '—' for x in pop)} | {y1} / {y2} / {y3} | {firstSv or '—'} · {fd or '—'} | {vd} | {bt[0]} / {bt[1]} / {bt[2]} | {' · '.join(str(o['dev'][x]) for x in DEV)} | {' · '.join(f'{x:.1f}' if x is not None else '—' for x in fdays)} | {fuelY:,} / {fuelA:,} | {empty} |")
json.dump(res, open(f'{D}/mk1745.json', 'w'), ensure_ascii=False)
print('\n'.join(out))

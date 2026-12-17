# T2143 표 → markdown(켬 · 끔 · 날 401 ~ 730)
import json, sys, collections, statistics as S
T = json.load(open(sys.argv[1]))
out = []
for arm in ('on', 'off'):
    R = sorted(T[arm]['rows'], key=lambda r: (r['day'], r['atk']))
    out.append('\n### %s — 싸움 %d · 공격승 %d\n' % ('켬(T1625 미설정)' if arm == 'on' else '끔(T1625_KNOWN_WORLD=0)', len(R), sum(r['win'] for r in R)))
    out.append('| 날(선포→싸움) | 공 → 방 · 명분 | 읽은 승산 · EU | 나간 몸 | 읽은 응전 ↔ 실제 막은 몸(마을) | 실제 응전 넣은 승산 | 공 무기 · 방 무기(읽음) | 죽음 공 · 방 | 끝 | 초 |')
    out.append('|---|---|---|---|---|---|---|---|---|---|')
    for r in R:
        out.append('| %s→%d | %s → %s · %s | %.2f · %s | %d(닿음 %d) | %d ↔ **%d**(%d) | %.2f | %.2f · %.2f | %d · %d | %s | %.0f |' % (
            r['declDay'], r['day'], r['atk'], r['df'], r['casus'], r['pWin'] or 0, ('%.1f' % r['EU']) if r['EU'] is not None else '-', r['force'], r['atkStart'] or 0,
            r['dEng'] or 0, r['defStart'] or 0, r['NU'] or 0, r.get('pAct', 0), r['wep'] or 0, r['dWep'] or 0, r['atkCas'], r['defCas'],
            ('공 궤주 %d' % r['routA']) if (r['routA'] or 0) > 0 and not r['win'] else ('방 궤주' if r['win'] else '방어승'), r['sec'] or 0))
    D = T[arm]['decl']; b = collections.Counter(d['casus'] for d in D)
    fought = set((r['atk'], r['declDay']) for r in R)
    nob = [d for d in D if (d['atk'], d['day']) not in fought]
    out.append('\n선포 %d(%s) · 싸움 없이 끝난 선포 %d' % (len(D), ' · '.join('%s %d' % kv for kv in b.most_common()), len(nob)))
print('\n'.join(out))

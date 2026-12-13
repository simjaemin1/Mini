# T2143 표 — 관찰기 JSONL(켬 · 끔) → 싸움마다 선포 때 읽은 것 ↔ 실제 · 어긋남 몫
import json, glob, sys, math, collections
AUX = 0.25
def load(d):
    ev = []
    for f in sorted(glob.glob(d + '/w-*.jsonl')):
        for l in open(f):
            try: ev.append(json.loads(l))
            except Exception: pass
    # 끊겨 다시 돈 마디(날 700 → 끔)의 앞 몫이 두 번 적힘 — (종류 · 날 · 전쟁 · 공) 같은 것은 하나만
    seen = set(); out = []
    for e in ev:
        if e['k'] in ('decl', 'battle', 'engage'):
            key = (e['k'], e['day'], e['id'], e['atk'])
            if key in seen: continue
            seen.add(key)
        out.append(e)
    return out
def deff(n, dWar, wep_n, arm_n, pal):   # war-core dEff 같은 식(읽은 꼴) — 응전 수 n 만 갈아 끼움
    n = max(1, n); aux = max(0, n - dWar)
    wep = min(1, wep_n / n); arm = min(1, arm_n / n)
    return max(1, dWar + aux * AUX) * (0.6 + 0.5 * wep + 0.3 * arm) * (1 + pal) * 1.25
def table(arm, ev, d0, d1):
    decl = {}; logs = collections.defaultdict(list); rows = []
    wars = {}
    for e in ev:
        if e['k'] == 'decl': decl[(e['id'], e['atk'])] = e
        if e['k'] == 'log': logs[e['day']].append(e['m'])
    for e in ev:
        if e['k'] != 'battle' or not (d0 <= e['day'] <= d1): continue
        D = decl.get((e['id'], e['atk'])); r = D['read'] if D else None; res = e['res']
        row = dict(arm=arm, day=e['day'], atk=e['atk'], df=e['def'], casus=e['casus'], live=e['live'], win=e['atkWin'],
                   declDay=D['day'] if D else None, pWin=D['planPWin'] if D else None, euP=(D['eu'] or {}).get('pWin') if D else None, EU=(D['eu'] or {}).get('EU') if D else None,
                   force=e['force'], mode=D['mode'] if D else None, cap=D['capReason'] if D else None,
                   dEng=r['dEng'] if r else None, NU=r['NU'] if r else None, dWar=r['dWar'] if r else None, pal=r['dPal'] if r else None,
                   atkStart=res.get('atkStart'), defStart=res.get('defStart'), atkDead=res.get('atkDead'), defDead=res.get('defDead'),
                   atkCas=e['atkCas'], defCas=e['defCas'], routA=res.get('routA'), routB=res.get('routB'), sec=res.get('tick'),
                   wep=D['wep'] if D else None, arm_=D['arm'] if D else None, dWep=r['dWep'] if r else None, dWeapQ=(e.get('defComp') or {}).get('weapQ'), aWeapQ=D['weapQ'] if D else None,
                   defArmed=(e.get('defComp') or {}).get('armed'), mrl=e.get('mrl'))
        if r:
            wepN = r['dWep'] * max(1, r['dEng']); armN = r['dArm'] * max(1, r['dEng'])
            dE0 = r['dEff']; aE0 = r['attF']
            dE1 = deff(res['defStart'], r['dWar'], wepN, armN, r['dPal'])    # 응전 수만 실제로(무장 몫은 같은 무기 수를 더 많은 몸에 나눔)
            # 응전 수 몫과 무장 희석 몫을 가름: 무장 비율을 읽은 값에 묶은 dEff
            n = max(1, res['defStart']); dE1n = max(1, r['dWar'] + max(0, n - r['dWar']) * AUX) * (0.6 + 0.5 * r['dWep'] + 0.3 * r['dArm']) * (1 + r['dPal']) * 1.25
            F = r['forceCount']; aS = res['atkStart'] or F
            aE1 = aE0 * (max(1, min(aS, r['warriors']) + max(0, aS - min(aS, r['warriors'])) * AUX) / max(1, min(F, r['warriors']) + max(0, F - min(F, r['warriors'])) * AUX))
            row['pAct'] = aE1 / (aE1 + dE1); row['pTurn'] = aE0 / (aE0 + dE1n)
            L = math.log(aE0 / dE0) - math.log(aE1 / dE1)    # 읽은 로그 승산비 − 실제 수 넣은 로그 승산비
            row['gapTurnout'] = math.log(dE1n / dE0); row['gapWepDil'] = math.log(dE1 / dE1n); row['gapAtk'] = math.log(aE0 / aE1); row['gapAll'] = L
        rows.append(row)
    return rows
def wars_summary(ev, d0, d1):
    dec = [e for e in ev if e['k'] == 'decl' and d0 <= e['day'] <= d1]
    return dec
if __name__ == '__main__':
    out = {}
    for arm in ('on', 'off'):
        ev = load('/tmp/t2143/obs-' + arm)
        out[arm] = dict(rows=table(arm, ev, 401, 730), rowsAll=table(arm, ev, 0, 730), decl=wars_summary(ev, 401, 730), declAll=wars_summary(ev, 0, 730),
                        logs=[e for e in ev if e['k'] == 'log' and 401 <= e['day'] <= 730 and ('선전포고' in e['m'] or '철수' in e['m'] or '전투' in e['m'] or '돌격' in e['m'] or '포위' in e['m'] or '항복' in e['m'] or '무혈' in e['m'])])
    json.dump(out, open(sys.argv[1] if len(sys.argv) > 1 else '/tmp/t2143/tab.json', 'w'), ensure_ascii=False, indent=0)
    for arm in ('on', 'off'):
        R = out[arm]['rows']; print('==', arm, '둘째 해 싸움', len(R), '공격승', sum(r['win'] for r in R), '선포', len(out[arm]['decl']), '· 처음부터 싸움', len(out[arm]['rowsAll']), '공격승', sum(r['win'] for r in out[arm]['rowsAll']))
        for r in R:
            print(r['day'], r['atk'] + '→' + r['df'], r['casus'], 'live' if r['live'] else 'hl', 'W' if r['win'] else 'L', 'pWin%.2f' % (r['pWin'] or 0), 'pAct%.2f' % r.get('pAct', 0), 'F', r['force'], 'aS', r['atkStart'], 'dEng', r['dEng'], 'dS', r['defStart'], 'NU', r['NU'], 'dead', r['atkCas'], r['defCas'], 'rout', r['routA'], r['routB'], 'sec', r['sec'])

def agg(R):
    import statistics as S
    R = [r for r in R if r.get('gapAll') is not None]
    if not R: return {}
    m = lambda k: S.mean(r[k] for r in R)
    med = lambda k: S.median(r[k] for r in R)
    G = sum(r['gapAll'] for r in R)
    return dict(n=len(R), pWin=m('pWin'), pWinMed=med('pWin'), euP=m('euP') if all(r['euP'] is not None for r in R) else None, pAct=m('pAct'), pTurn=m('pTurn'),
                dEng=m('dEng'), defStart=m('defStart'), NU=m('NU'), force=m('force'), atkStart=m('atkStart'),
                shTurn=sum(r['gapTurnout'] for r in R) / G, shWep=sum(r['gapWepDil'] for r in R) / G, shAtk=sum(r['gapAtk'] for r in R) / G,
                atkDead=sum(r['atkCas'] for r in R), defDead=sum(r['defCas'] for r in R), routAll=sum(1 for r in R if (r['routA'] or 0) > 0),
                live=sum(1 for r in R if r['live']), defOverEng=sum(1 for r in R if r['defStart'] > r['dEng']))
if __name__ == '__main__':
    for arm in ('on', 'off'):
        for nm in ('rows', 'rowsAll'):
            print(arm, nm, {k: (round(v, 3) if isinstance(v, float) else v) for k, v in agg(out[arm][nm]).items()})

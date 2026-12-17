#!/usr/bin/env python3
# T1975 털린 번마다 표 — 판 기록 + t1975(떠날 때 읽은 길 위험 · 단) + t1948(문 끝 b-none) 을 맞대어
# 쓰기: table.py <sbc-*.log> <*.t1975.jsonl> <*.t1948.jsonl> [마을=광산1] [뒤 보는 날=15]
import re, sys, json, collections
log, f75, f48 = sys.argv[1:4]
V = sys.argv[4] if len(sys.argv) > 4 else '광산1'
W = int(sys.argv[5]) if len(sys.argv) > 5 else 15
rd = re.compile(r'캐러밴#(\d+) 출발: (\S+)→(\S+) (\w+)×(\d+) 호위(\d+).*econ d(\d+)')
rw = re.compile(r'D(\d+) 캐러밴#(\d+)\((\S+)→(\S+) (가는 길|귀로)[^)]*\) ↔ 도적단#(\d+) (\d+)명 — (.*)')
rm = re.compile(r'D(\d+) 도적단#(\d+) \d+명이 길목\((\d+),(\d+)\)에서 캐러밴#(\d+)')
rl = re.compile(r'D(\d+) 약탈 (\S+)→(\S+) (\w+) ([\d.]+) → 단#(\d+)')
dep = {}; raids = []; choke = {}; loot = collections.defaultdict(list); pairDep = collections.defaultdict(list)
allRaidVil = collections.Counter(); allDepVil = collections.Counter()
for line in open(log, encoding='utf-8', errors='replace'):
    m = rd.search(line)
    if m:
        cid, a, b, res, amt, esc, d = m.groups(); dep[cid] = (a, b, res, int(amt), int(esc), int(d))
        pairDep['|'.join(sorted((a, b)))].append(int(d)); allDepVil[a] += 1; continue
    if '[도적]' not in line: continue
    m = rm.search(line)
    if m: choke[m.group(5)] = (int(m.group(3)), int(m.group(4))); continue
    m = rl.search(line)
    if m: loot[(int(m.group(1)), m.group(2), m.group(3))].append((m.group(4), float(m.group(5)))); continue
    m = rw.search(line)
    if m:
        d, cid, a, b, leg, gid, gn, out = m.groups()
        allRaidVil[a] += 1
        if V in (a, b):
            o = '달아남' if '달아났' in out else ('막아냄' if ('막아' in out or '물리' in out or '격퇴' in out) else re.sub(r'\(세기.*?\)|[\d.]+', '', out).strip()[:20])
            raids.append(dict(d=int(d), id=cid, a=a, b=b, leg=leg, gang=int(gid), n=int(gn), out=o))
D75 = {}
for l in open(f75):
    try: r = json.loads(l); D75[r['day']] = r
    except Exception: pass
END = {}
for l in open(f48):
    try: r = json.loads(l); END[r['day']] = r.get('end', {})
    except Exception: pass
rows = []; seen = collections.Counter()
for r in raids:
    pair = '|'.join(sorted((r['a'], r['b']))); other = r['b'] if r['a'] == V else r['a']
    dp = dep.get(r['id']); dday = dp[5] if dp else r['d']
    seen[pair] += 1
    ndep = sum(1 for x in pairDep[pair] if x <= r['d'])
    p75 = D75.get(dday, {}); P = p75.get('P', {}).get(other)
    g = next((x for x in D75.get(r['d'], {}).get('gangs', []) if x[0] == r['gang']), None)
    lost = loot.get((r['d'], r['a'], r['b'])) or []
    # 털린 뒤 W 날: 제 캐러밴 떠남(곳 · 호위) · b-none 날 · 토벌 대기
    after = sorted((v[5], v[1], v[4]) for k, v in dep.items() if v[0] == V and r['d'] < v[5] <= r['d'] + W)
    bnone = sum(1 for dd in range(r['d'] + 1, r['d'] + W + 1) if any(k.startswith(V + '|b-') for k in END.get(dd, {})))
    sup = max((D75.get(dd, {}).get('supCd', 0) for dd in range(r['d'], r['d'] + W + 1)), default=0)
    gsup = any(x[4] for dd in range(r['d'], r['d'] + W + 1) for x in D75.get(dd, {}).get('gangs', []))
    risk = max((D75.get(dd, {}).get('risk', 0) for dd in range(r['d'], r['d'] + W + 1)), default=0)
    war = max((D75.get(dd, {}).get('war', 0) for dd in range(r['d'], r['d'] + W + 1)), default=0)
    rows.append(dict(d=r['d'], dep=dday, cv=r['id'], way=f"{r['a']}→{r['b']}", leg=r['leg'], esc=dp and dp[4], cargo=dp and f'{dp[2]}×{dp[3]}', gang=r['gang'], n=r['n'], gfood=g and g[2], camp=g and g[3], choke=choke.get(r['id']), out=r['out'], lost=lost,
                     readRisk=P and P[0], readGang=P and P[2], pairRate=f'{seen[pair]}/{ndep}', after=[f'{x[0]}:{x[1]}·호{x[2]}' for x in after], bnone=bnone, supCd=sup, gsup=gsup, riskMax=round(risk, 3), war=war))
for x in rows: print(json.dumps(x, ensure_ascii=False))
print(json.dumps(dict(V=V, raids=len(rows), raidsByVil=allRaidVil.most_common(12), depByVil={k: allDepVil[k] for k, _ in allRaidVil.most_common(12)}), ensure_ascii=False))

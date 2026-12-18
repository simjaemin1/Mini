import json, subprocess, sys
items = set()
D = {}
for arm in ['s-on', 's-off', 'w-on', 'w-off']:
    try:
        R = json.load(open(f'/home/user/t2242/{arm}/run.json'))
    except Exception:
        continue
    D[arm] = R['guests']
    for g in R['guests']:
        items |= set((g.get('gain') or {}).keys())
K = json.loads(subprocess.check_output(['node', '-e', "const K=require('./server/kcal');const o={};for(const a of process.argv.slice(1))o[a]=K.kcalOf(a)||0;console.log(JSON.stringify(o))"] + sorted(items), cwd='/home/user/Mini'))
print('| 철 | 마을 | 켬 kcal(품목) | 끔 kcal(품목) | 쓰러짐 켬/끔 | 끝 배고픔 켬/끔 | 군락 권함 켬/끔 |')
print('|---|---|---|---|---|---|---|')
for se, a, b in [('여름 7월 14일', 's-on', 's-off'), ('겨울 1월 14일', 'w-on', 'w-off')]:
    if a not in D or b not in D: continue
    for ga, gb in zip(D[a], D[b]):
        def k(g):
            G = g.get('gain') or {}
            parts = [(i, n, n * K.get(i, 0)) for i, n in G.items() if K.get(i, 0) > 0]
            return sum(p[2] for p in parts), ' · '.join(f'{i} {n}' for i, n, _ in parts)
        ka, pa = k(ga); kb, pb = k(gb)
        print(f"| {se} | {ga['vname']} | {ka:,.0f} ({pa}) | {kb:,.0f} ({pb}) | {ga['downs']} / {gb['downs']} | {ga['end'].get('hunger')} / {gb['end'].get('hunger')} | {ga.get('groveGuide', 0)} / {gb.get('groveGuide', 0)} |")

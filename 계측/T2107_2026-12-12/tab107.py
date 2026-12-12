# T2107 표 도구: obs107-*.json → 자원마다 당김 · 늘어남(자리별) · 줄어듦(자리별). 쓰임: python3 tab107.py <폴더> [자원…]
import json, glob, sys
fs = [json.load(open(f)) for f in glob.glob(sys.argv[1] + '/obs107-*.json')]
d = max(fs, key=lambda x: x['villages'])
only = set(sys.argv[2:])
SUB = 'tickSubsistence@'
rows = []
for r, R in d['res'].items():
    if only and r not in only: continue
    inc = sum(v[0] for v in R.values()); dec = sum(v[1] for v in R.values())
    sub = sum(v[1] for k, v in R.items() if k.startswith(SUB))
    rows.append((sub, r, inc, dec, R))
rows.sort(reverse=True)
print('days', d['days'], 'villages', d['villages'], 'npcDays', d['npcDays'], 'diet', sorted(d['diet']))
for sub, r, inc, dec, R in rows:
    if sub <= 0: continue
    print(f"\n## {r} 살림 {d['subsTab'].get(r):.4f}/사람/날 · 처음 {d['start'].get(r,0):,.0f} · 끝 {d['end'].get(r,0):,.0f} · 늘어남 {inc:,.0f} · 줄어듦 {dec:,.0f} · 당김 {sub:,.0f} ({100*sub/inc if inc else float('nan'):.1f} % of 늘어남)")
    for k, v in sorted(R.items(), key=lambda x: -(x[1][0] + x[1][1]))[:14]:
        print(f"   {k:55s} +{v[0]:>12,.1f}  -{v[1]:>12,.1f}  n={v[2]}")

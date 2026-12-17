# T2078 ⑤ — 실제 시계 한 밤(켬) 광산2 몸마다 ↔ 같은 집 자리 · 같은 방한 봇(T2074 cmp2 꼴 · 밤 앞 집 안 걸음 = 1056.15, 0.92)
import json,subprocess,os,statistics as st
WARM={'fur':45,'hide':23,'leather':23,'hemp':17,'ramie':19}
o=json.load(open('obs/real-on.json'));g=[b for b in o['bodies'].values() if b['v']==2]
rows=[]
for b in g:
  n=b['nights'][-1]; real=n['morn'] if n.get('done') else n['hpMin']; preN=max(0,round(b['dt']-n['dt']))
  w=WARM.get(b['cl'],0) if b['cl'] not in (None,'U') else 0
  env=dict(os.environ,T2070_WARM=str(w),T2074_HOUSE=f"{b['x']},{b['y']},{b['sh']}",T2074_DSHIFT='56',T1958_COLD_SHELTER='0',T2074_PRE=f'1056.15,0.92,{preN}')
  out=subprocess.run(['node','t2078-bot.js','night2','0',str(n['t0']),str(n['ph0']),str(round(n['dt'])),'vil'],env=env,capture_output=True,text=True).stdout
  r=json.loads([l for l in out.splitlines() if l.startswith('{')][0])
  rows.append(dict(cl=b['cl'],w=w,sh=b['sh'],real=real,bot=r['morning'],done=bool(n.get('done'))))
json.dump(rows,open('cmp5.json','w'))
def grp(lab,f):
  s=[r for r in rows if f(r)]
  if not s: print(lab,'n 0'); return
  d=[r['bot']-r['real'] for r in s]
  print(f"{lab} n {len(s)} · 실제 가운데 {st.median([r['real'] for r in s])} (최저 {min(r['real'] for r in s)}) · 봇 {st.median([r['bot'] for r in s])} (최저 {min(r['bot'] for r in s)}) · 차 가운데 {st.median(d):+} · 가장 큰 차 {max(d,key=abs):+}")
grp('all  ',lambda r:True); grp('hemp ',lambda r:r['cl']=='hemp'); grp('ramie',lambda r:r['cl']=='ramie'); grp('bare ',lambda r:r['w']==0)
print('cl',{k:sum(1 for r in rows if r['cl']==k) for k in set(r['cl'] for r in rows)})

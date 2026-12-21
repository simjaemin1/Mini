# e2e-ui.js 사본을 지어 시설 탭을 40번 눌러 "닫힐 때까지 ms" 를 센다 (T2323 · 재기: python3 이것 && unshare -n bash -c "python3 계측/T2323_2026-12-21/loup.py && LIB_PORT_DIR=/tmp/lp-a node scripts/_probe-ui.js")
s=open('scripts/e2e-ui.js',encoding='utf8').read()
old="""    await page.evaluate((s2) => document.querySelector(`#sidebar .sb-icon[data-side="${s2}"]`).click(), ic.side);
    await sleep(450);"""
assert s.count(old)==1
new="""    if (ic.side === 'facility') { const res = []; for (let tr = 0; tr < 40; tr++) { await page.evaluate(() => { if (activeSide) closeSide(); }); await sleep(100 + Math.floor(Math.random() * 1300)); await page.evaluate(() => { document.querySelector('#sidebar .sb-icon[data-side="facility"]').click(); window.__t23o = performance.now(); }); let ct = -1; for (let q = 0; q < 120; q++) { const st = await page.evaluate(() => activeSide === 'facility' ? -1 : Math.round(performance.now() - window.__t23o)); if (st >= 0) { ct = st; break; } await sleep(25); } res.push(ct); } console.log('[PROBE] closeMs=' + res.join(',') + ' under450=' + res.filter((x) => x >= 0 && x < 450).length + '/40 never=' + res.filter((x) => x < 0).length); process.exit(0); }
""" + old
open('scripts/_probe-ui.js','w',encoding='utf8').write(s.replace(old,new))

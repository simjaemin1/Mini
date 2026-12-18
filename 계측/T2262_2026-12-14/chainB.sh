# ㉯ 광산1 가장자리 · 깬 뒤 30분(뒤) → ㉰ 여름 낮 손님 둘(농촌1 · 어촌2 · 날 100 live-d100b · 30분) 앞(t2262b = 이 카드 앞 코드) → 뒤
cd /home/user/Mini-fw
rm -rf /tmp/t2262-w && timeout 3900 node 계측/T2262_2026-12-14/night3.js --day 691 --base /tmp/t2250-base691.db --guests 광산1@가장자리 --at 68667,65801 --wake-after 30 --outdir /tmp/t2262-w --cap 58 > /tmp/t2262-w.log 2>&1
sleep 5
cd /home/user/t2262b
rm -rf /tmp/t2262-db && timeout 2700 node 계측/T2262_2026-12-14/guest60.js --guests 농촌1,어촌2 --outdir /tmp/t2262-db --cap 30 > /tmp/t2262-db.log 2>&1
sleep 5
cd /home/user/Mini-fw
rm -rf /tmp/t2262-da && timeout 2700 node 계측/T2262_2026-12-14/guest60.js --guests 농촌1,어촌2 --outdir /tmp/t2262-da --cap 30 > /tmp/t2262-da.log 2>&1
echo DONE

cd /home/user/Mini
export T745_VCLOCK=1 VILLAGE_CARAVAN_MAX=0 T400_BUILD_ACT=0 T699_ROUTE_CACHE=/tmp/durango-route-cache T2124_OUT=/home/user/t2140/off7r/obs T2140_OUT=/home/user/t2140/off7r/vil.json NODE_OPTIONS="--require /home/user/Mini/계측/T2124_2026-12-12/obs124.cjs --require /home/user/Mini/계측/T2140_2026-12-12/obs140.cjs"
if [ -f /home/user/t2140/off7r/progress.json ]; then node scripts/t1308-long-run.js --resume /home/user/t2140/off7r >> /home/user/t2140/off7r/run.out 2>&1; else node scripts/t1308-long-run.js 400 7 --every 100 --dir /home/user/t2140/off7r --tag off > /home/user/t2140/off7r/run.out 2>&1; fi
echo rc=$? >> /home/user/t2140/off7r/run.out

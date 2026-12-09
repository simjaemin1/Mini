#!/bin/bash
# boot.sh <rundir> <epoch>
R=$1; E=$2
cd /home/user/winter
T1972_ROOT=/home/user/winter T1972_DAY=370 T1972_EPOCH=$E T1972_DAYSAVE=$T1972_DAYSAVE T1972_OBS=$R/obs.jsonl NODE_OPTIONS="--require /root/t1972/rs/obs.cjs" \
PORT=${ZP:-45020} ZONE_ID=hanbando DB_PATH=$R/zone.db CENTRAL_URL=http://localhost:1 ENABLE_VILLAGES=1 VILLAGE_DAY_MS=${DAYMS:-60000} T487_SNOW=1 \
node /root/t1972/rs/wrap.js >> $R/zone.log 2>&1 &
echo $!

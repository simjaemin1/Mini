#!/usr/bin/env bash
echo "$(date -u +%FT%TZ) 시작: $1" >> /root/wt/r1544/cmd.log
bash -c "$1"; echo "$(date -u +%FT%TZ) 끝 rc=$?: $1" >> /root/wt/r1544/cmd.log

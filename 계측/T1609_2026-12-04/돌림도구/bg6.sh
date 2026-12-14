#!/bin/bash
cd /tmp/wt-t1553; export LIB_PORT_HOLD_MS=7200000
n=$1; shift
while [ -e /tmp/t1609-B1.running ]; do sleep 60; done
node 계측/T1609_2026-12-04/t1609-c6.js "$@" > /tmp/t1609-res/$n.log 2>&1; echo DONE >> /tmp/t1609-res/$n.log

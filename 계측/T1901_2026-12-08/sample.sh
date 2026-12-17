#!/bin/bash
# 30초 표본 — <팔> <폴더>
while true; do l=$(tail -n 1 $2/progress.txt 2>/dev/null); echo "$(date -u +%Y-%m-%dT%H:%M:%S.000Z) · $l" >> /tmp/t1813-samples-$1.txt; sleep 30; done

#!/usr/bin/env bash
# (@regress 없음 — CI 브라우저 잡 둘(`regress-unit.yml` browser · `webkit.yml`)이 부른다)
# === scripts/ci-playwright.sh — CI 러너에 playwright 와 브라우저 엔진 하나를 세운다 (T2362) ===
# package.json 에는 안 넣는다(브라우저를 안 쓰는 잡 서른 남짓까지 설치가 길어진다) — 판 번호는 여기 하나.
# 쓰는 법: bash scripts/ci-playwright.sh chromium|webkit [엔진…]
set -eu
PW_VERSION=1.63.0   # 클라우드 상자에 깔린 것과 같은 판
npm install --no-save --no-audit --no-fund "playwright@${PW_VERSION}"
npx playwright install --with-deps "$@"

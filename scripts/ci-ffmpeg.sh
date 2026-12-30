#!/usr/bin/env bash
# === scripts/ci-ffmpeg.sh — CI 러너에 ffmpeg 를 받는다(test-audio ⑭b 이음새 자) [T2475] ===
#   한 번에 FF_CAP 초(3분)까지 · 두 번. 상한은 root 쪽에서 건다(`sudo timeout` — 바깥 `timeout sudo` 는 root 아이를 못 죽인다).
#   끝내 못 받아도 0 으로 끝난다: 다른 하네스는 돌고, test-audio 가 "ffmpeg 이 없어 이음새를 못 쟀다" 빨강을 낸다(초록으로 안 샌다).
CAP="${FF_CAP:-180}"
for i in 1 2; do
  if command -v ffmpeg >/dev/null 2>&1; then echo "ffmpeg 있음"; exit 0; fi
  sudo timeout -k 10 "$CAP" bash -c 'dpkg --configure -a; apt-get -o Acquire::http::Timeout=30 -o Acquire::Retries=2 update -qq && DEBIAN_FRONTEND=noninteractive apt-get -o Acquire::http::Timeout=30 -o Acquire::Retries=2 install -y -qq ffmpeg' \
    || echo "::warning::ffmpeg 받기 ${i}번째 실패(상한 ${CAP}초 · 끝 값 $?)"
done
command -v ffmpeg >/dev/null 2>&1 || echo "::warning::ffmpeg 을 끝내 못 받았다 — test-audio ⑭b 가 못 쟀다 빨강을 낸다"
exit 0

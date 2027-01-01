#!/usr/bin/env bash
# === scripts/ci-ffmpeg.sh — CI 러너에 ffmpeg 를 받는다(test-audio ⑭b 이음새 자) [T2475 · T2501] ===
#   apt(보통 20초) → 안 되면 PyPI 에 든 굳은 판 하나(지문을 맞대 본다) → 그래도 안 되면 apt 한 번 더. 상한은 그대로 한 번에 FF_CAP 초(3분).
#   ★[T2501] 같은 apt 를 두 번 부르면 두 번 다 멎는다(CI 8431 · 8478 · 8504 가 180초 × 2 로 빨강) — 둘째는 다른 창고에서 받는다.
#     ⚠아무 판이나 안 된다: 2018년 판(npm `@ffmpeg-installer` 4.1)은 ogg 끝을 달리 잘라 성한 이음새 다섯을 0 dB 위로 읽는다. 아래 판은 apt 판과 열한 장 답이 같다.
#     apt 가 무엇을 하다 멎었는지도 남긴다(종전 `-qq` 는 아무 줄도 안 남겨 까닭을 못 가렸다).
#   상한은 root 쪽에서 건다(`sudo timeout` — 바깥 `timeout sudo` 는 root 아이를 못 죽인다).
#   끝내 못 받아도 0 으로 끝난다: 다른 하네스는 돌고, test-audio 가 "ffmpeg 이 없어 이음새를 못 쟀다" 빨강을 낸다(초록으로 안 샌다).
#   시험 손잡이: `FF_APT=0` = apt 를 못 받는 꼴(둘째 길만 본다) · `FF_DIR` = 둘째 길이 놓는 자리
CAP="${FF_CAP:-180}"
WHL_URL=https://files.pythonhosted.org/packages/5d/14/3b70aad546d18016d41ab45f41046ea0ab857a9b353fdf12f3f07a7a6f15/imageio_ffmpeg-0.8.2-py3-none-manylinux_2_28_x86_64.whl
WHL_SHA256=4749aa8d7c46c0c194373e97d0dba0b8cee66cd1c4fcea84a91ac37d46f79dc1
LOG="$(mktemp)"
have() { command -v ffmpeg >/dev/null 2>&1; }
by_apt() {
  [ "${FF_APT:-1}" = 0 ] && { echo "::warning::ffmpeg apt 길을 껐다(FF_APT=0)"; return 1; }
  sudo timeout -k 10 "$CAP" bash -c 'dpkg --configure -a; apt-get -o Acquire::http::Timeout=30 -o Acquire::Retries=2 update && DEBIAN_FRONTEND=noninteractive apt-get -o Acquire::http::Timeout=30 -o Acquire::Retries=2 install -y ffmpeg' >"$LOG" 2>&1 && return 0
  echo "::warning::ffmpeg apt 받기 실패(상한 ${CAP}초 · 끝 값 $?)"; echo "apt 가 마지막으로 적은 줄:"; tail -n 8 "$LOG"; return 1
}
by_whl() {
  local d="${FF_DIR:-$HOME/.local/ffmpeg}" t; t="$(mktemp)"
  timeout 90 curl -fsSL --retry 2 --connect-timeout 20 -o "$t" "$WHL_URL" || { echo "::warning::ffmpeg 둘째 길 받기 실패(끝 값 $?)"; return 1; }
  echo "$WHL_SHA256  $t" | sha256sum -c --status || { echo "::warning::ffmpeg 둘째 길의 지문이 다르다 — 안 쓴다"; return 1; }
  mkdir -p "$d" && unzip -p "$t" 'imageio_ffmpeg/binaries/ffmpeg-*' >"$d/ffmpeg" && chmod +x "$d/ffmpeg" && "$d/ffmpeg" -version | head -n 1 || return 1
  PATH="$d:$PATH"; [ -z "${GITHUB_PATH:-}" ] || echo "$d" >>"$GITHUB_PATH"   # 다음 걸음(하네스)도 본다
}
have && { echo "ffmpeg 있음"; exit 0; }
by_apt || by_whl || by_apt
have || echo "::warning::ffmpeg 을 끝내 못 받았다 — test-audio ⑭b 가 못 쟀다 빨강을 낸다"
exit 0

#!/bin/bash
# Gets a fresh workspace ready to build Keystimate videos. Safe to run more than once.
set -e
cd "$(dirname "$0")/.."
pip install --break-system-packages -q kokoro-onnx soundfile pillow playwright >/dev/null 2>&1 || true
python3 -c "import playwright" && (python3 -m playwright install chromium >/dev/null 2>&1 || true)
mkdir -p ~/.fonts
[ -s ~/.fonts/Fraunces.ttf ] || curl -sSL -o ~/.fonts/Fraunces.ttf "https://raw.githubusercontent.com/google/fonts/main/ofl/fraunces/Fraunces%5BSOFT%2CWONK%2Copsz%2Cwght%5D.ttf"
fc-cache -f >/dev/null 2>&1 || true
npm run build --silent >/dev/null
echo "Ready. Build a video with: python3 marketing/make_video.py marketing/videos/<name>.json"

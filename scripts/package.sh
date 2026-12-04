#!/usr/bin/env bash
# Packs extension/ into dist/github-tab-sweeper-<version>.zip for the Chrome Web Store.
set -euo pipefail
cd "$(dirname "$0")/.."
version=$(python3 -c 'import json; print(json.load(open("extension/manifest.json"))["version"])')
mkdir -p dist
out="dist/github-tab-sweeper-$version.zip"
rm -f "$out"
(cd extension && zip -qr "../$out" . -x '.*')
echo "$out"

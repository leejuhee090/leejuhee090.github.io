#!/bin/sh
set -eu
cd "$(dirname "$0")"
test ! -e vendor || { echo 'vendor already exists'; exit 1; }
tmp=$(mktemp -d ./restore.XXXXXX)
trap 'rm -rf "$tmp"' EXIT
(
 cd "$tmp"
 archive=$(npm pack --ignore-scripts --silent @mediapipe/tasks-vision@0.10.14)
 tar -xzf "$archive"
 mkdir -p vendor/mediapipe
 cp -R package/wasm package/package.json package/vision_bundle.mjs vendor/mediapipe/
 curl --fail --location --proto '=https' -o vendor/magic_touch.tflite https://storage.googleapis.com/mediapipe-models/interactive_segmenter/magic_touch/float32/1/magic_touch.tflite
 echo 'e24338a717c1b7ad8d159666677ef400babb7f33b8ad60c4d96db4ecf694cd25  vendor/magic_touch.tflite' | shasum -a 256 -c -
)
mv "$tmp/vendor" vendor

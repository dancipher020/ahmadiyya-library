#!/usr/bin/env bash
# Downloads the on-phone AI model (multilingual-e5-small, quantized ONNX) into www/models/ for offline use.
set -eu
M=Xenova/multilingual-e5-small
D=www/models/$M; mkdir -p "$D/onnx"
for f in config.json tokenizer.json tokenizer_config.json special_tokens_map.json onnx/model_quantized.onnx; do
  curl -sfL --retry 3 "https://huggingface.co/$M/resolve/main/$f" -o "$D/$f" || echo "::warning::could not download $f"
done
du -sh "$D"

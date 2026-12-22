#!/bin/sh
# Rebuilds index.html (single file, everything inlined) from src/
set -e
cd "$(dirname "$0")"
npx esbuild src/scene.js --bundle --minify --format=iife --outfile=scene.bundle.js
npx esbuild src/pages.js --bundle --minify --format=iife --loader:.css=text --outfile=pages.bundle.js
python3 build.py

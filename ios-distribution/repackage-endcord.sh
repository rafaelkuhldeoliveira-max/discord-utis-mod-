#!/usr/bin/env bash
# Repackage the pinned upstream Endcord release for sideload testing.
# No decryption or signature bypass. GBox must sign the resulting IPA.
set -euo pipefail
root="$(cd "$(dirname "$0")/.." && pwd)"
build_id="$1"
[[ "$build_id" =~ ^[0-9]+$ ]]
preview="$root/distribuicao/ios/0.1.0-preview/$build_id"
out="$root/output-gbox"
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
mkdir -p "$out"
test ! -e "$out/OraculoX.ipa"
(cd "$preview" && shasum -a 256 -c SHA256SUMS.txt)
curl --proto '=https' --proto-redir '=https' -fLsS --retry 3 --max-time 600 \
  -o "$work/Endcord.ipa" \
  https://github.com/Endcord/endcord-mobile/releases/download/ios-v1.0.8/Endcord.ipa
echo "167f686252b51af40057b2307c5ede22ef096c503772256f9dd8e0559a677279  $work/Endcord.ipa" | shasum -a 256 -c -
python3 - "$work/Endcord.ipa" <<'PY'
import pathlib, sys, zipfile
with zipfile.ZipFile(sys.argv[1]) as z:
    seen = set()
    for n in z.namelist():
        p = pathlib.PurePosixPath(n)
        if p.is_absolute() or ".." in p.parts or n in seen:
            raise SystemExit("Unsafe archive path: " + n)
        seen.add(n)
PY
mkdir "$work/source"
unzip -q "$work/Endcord.ipa" -d "$work/source"
app="$(find "$work/source/Payload" -maxdepth 1 -type d -name '*.app' -print -quit)"
test -n "$app"
test "$(find "$work/source/Payload" -maxdepth 1 -type d -name '*.app' | wc -l | tr -d ' ')" = 1
test "$(plutil -extract CFBundleShortVersionString raw "$app/Info.plist")" = 354.0
exe="$(plutil -extract CFBundleExecutable raw "$app/Info.plist")"
loader="$app/Frameworks/Endcord.dylib"
test -f "$loader"
test ! -L "$loader"
otool -L "$app/$exe" > "$work/app-loads.txt"
grep -q Endcord.dylib "$work/app-loads.txt"
otool -arch arm64 -l "$app/$exe" > "$work/loadcommands.txt"
if awk '/^[[:space:]]*cryptid / && $2 != 0 {encrypted=1} END {exit !encrypted}' "$work/loadcommands.txt"; then
  echo "Encrypted base refused; no DRM removal." >&2; exit 1
fi
test "$(otool -D "$loader" | tail -n 1)" = "$(otool -D "$preview/OraculoX.dylib" | tail -n 1)"
file "$preview/OraculoX.dylib" | grep -q arm64
grep -aq 'No signed release' "$preview/OraculoX.dylib"
grep -aq "$build_id/endcord.min.js" "$preview/OraculoX.dylib"
otool -L "$loader" | tail -n +2 | awk '{print $1}' | sort -u > "$work/old-deps"
otool -L "$preview/OraculoX.dylib" | tail -n +2 | awk '{print $1}' | sort -u > "$work/new-deps"
comm -13 "$work/old-deps" "$work/new-deps" | grep -vE '^(/usr/lib/|/System/Library/)' > "$work/unexpected-deps" || true
test ! -s "$work/unexpected-deps" || { cat "$work/unexpected-deps"; exit 1; }
cp "$preview/OraculoX.dylib" "$loader"
cmp "$preview/OraculoX.dylib" "$loader"
for binary in "$app/$exe" "$app"/Frameworks/*.framework/* "$app"/Frameworks/*.dylib; do
  if [ -f "$binary" ]; then
    case "$(file -b "$binary")" in *Mach-O*) nm -gU "$binary" 2>/dev/null | awk '{ print $NF }' || true ;; esac
  fi
done | sort -u > "$work/exported.txt"
nm -u "$loader" | { grep 'facebook3jsi' || true; } | awk '{print $NF}' | sort -u > "$work/needed.txt"
test -s "$work/needed.txt"
comm -23 "$work/needed.txt" "$work/exported.txt" > "$work/missing.txt"
test ! -s "$work/missing.txt" || { cat "$work/missing.txt"; exit 1; }
plutil -replace CFBundleDisplayName -string 'Oráculo X' "$app/Info.plist" || plutil -insert CFBundleDisplayName -string 'Oráculo X' "$app/Info.plist"
extension="$app/PlugIns/BroadcastUpload.appex"
if [ -f "$extension/BroadcastUpload" ]; then
  otool -L "$extension/BroadcastUpload" | grep Endcord.dylib
  plutil -replace CFBundleDisplayName -string 'Oráculo X' "$extension/Info.plist" || plutil -insert CFBundleDisplayName -string 'Oráculo X' "$extension/Info.plist"
fi
(cd "$work/source" && zip -qry "$out/OraculoX.ipa" Payload)
unzip -tq "$out/OraculoX.ipa"
relative="Payload/$(basename "$app")/Frameworks/Endcord.dylib"
unzip -p "$out/OraculoX.ipa" "$relative" > "$work/check.dylib"
cmp "$preview/OraculoX.dylib" "$work/check.dylib"
(cd "$out" && shasum -a 256 OraculoX.ipa > SHA256SUMS.txt)
printf '%s\n' "Base: Endcord iOS 1.0.8 / Discord 354.0 (official Endcord release)" \
  "OraculoX preview: $build_id" "JSI compatibility and loader integrity checked" \
  "Requires valid GBox signing; not yet tested on a physical iPhone" > "$out/BUILD.txt"
ls -lh "$out"

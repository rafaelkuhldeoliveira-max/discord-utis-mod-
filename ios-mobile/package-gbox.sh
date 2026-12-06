#!/usr/bin/env bash
# Package the verified OraculoX preview for an authorized, already-unencrypted IPA.
# macOS with Xcode command-line tools and Python 3.12.
# The resulting IPA must be signed by the user's authorized GBox certificate.
set -euo pipefail
if [[ $# != 3 ]]; then
  echo "Uso: $0 base-autorizada.ipa SHA256 OraculoX.ipa" >&2
  exit 2
fi
base_ipa="$(python3 -c 'import os,sys;print(os.path.abspath(sys.argv[1]))' "$1")"
expected="$2"
output="$(python3 -c 'import os,sys;print(os.path.abspath(sys.argv[1]))' "$3")"
root="$(cd "$(dirname "$0")/.." && pwd)"
preview="$root/distribuicao/ios/0.1.0-preview/47598531301"
[[ -f "$base_ipa" && ! -e "$output" && "$output" == *.ipa ]]
[[ "$expected" =~ ^[a-fA-F0-9]{64}$ ]]
actual="$(shasum -a 256 "$base_ipa" | awk '{print $1}')"
[[ "$actual" == "$(printf '%s' "$expected" | tr '[:upper:]' '[:lower:]')" ]] || { echo "SHA256 da base incorreto"; exit 1; }
(cd "$preview" && shasum -a 256 -c SHA256SUMS.txt)
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
# Verify the archive and the main executable before calling the packager.
python3 - "$base_ipa" "$work" <<'PY'
import pathlib, plistlib, stat, sys, zipfile
p, work = sys.argv[1:]
with zipfile.ZipFile(p) as z:
    names = z.namelist()
    if len(set(names)) != len(names):
        raise SystemExit("IPA com caminhos duplicados.")
    for entry in z.infolist():
        path = pathlib.PurePosixPath(entry.filename)
        if path.is_absolute() or ".." in path.parts or stat.S_ISLNK(entry.external_attr >> 16):
            raise SystemExit("IPA com caminho inseguro.")
    infos = [n for n in names if len(pathlib.PurePosixPath(n).parts) == 3 and n.startswith("Payload/") and n.endswith(".app/Info.plist")]
    if len(infos) != 1:
        raise SystemExit("IPA deve conter exatamente um app principal.")
    info = plistlib.loads(z.read(infos[0]))
    if info.get("CFBundleIdentifier") != "com.hammerandchisel.discord":
        raise SystemExit("A base precisa ser uma copia autorizada do Discord.")
    version = info.get("CFBundleShortVersionString", "")
    if not version.split(".")[0].isdigit() or int(version.split(".")[0]) < 332:
        raise SystemExit("Discord 332+ necessario.")
    exe = info.get("CFBundleExecutable")
    if not isinstance(exe, str) or "/" in exe or exe in ("", ".", ".."):
        raise SystemExit("Executavel invalido.")
    root = infos[0].rsplit("/", 1)[0]
    if any(n.startswith(root + "/Frameworks/") and n.endswith(".dylib") and n.count("/") == 3 for n in names):
        raise SystemExit("Use uma base limpa, sem tweaks anteriores.")
    pathlib.Path(work, "base-executable").write_bytes(z.read(root + "/" + exe))
    print("Base Discord", version, "identificada.")
PY
otool -arch arm64 -l "$work/base-executable" > "$work/loadcommands.txt"
if awk '/^[[:space:]]*cryptid / && $2 != 0 {encrypted=1} END {exit !encrypted}' "$work/loadcommands.txt"; then
  echo "A base esta criptografada; este empacotador nao remove DRM." >&2
  exit 1
fi
# Match the verified Endcord build's native package, with no fake signing.
python3 -m venv "$work/venv"
"$work/venv/bin/pip" install --disable-pip-version-check "https://github.com/asdfzxcvbn/pyzule-rw/archive/740d3716dcd98c20c000f12cdb88f1f0b2a533a4.zip"
"$work/venv/bin/cyan" -i "$base_ipa" -o "$work/OraculoX.ipa" \
  -f "$preview/com.endcord.tweak_1.0.8_iphoneos-arm64.deb" \
  -n "Oraculo X" -m 16.0 -w -g -q -d
# Inspect the actual output rather than trusting the packager exit status.
unzip -q "$work/OraculoX.ipa" -d "$work/output"
app="$(find "$work/output/Payload" -maxdepth 1 -type d -name '*.app' -print -quit)"
[[ -n "$app" ]]
exe="$(/usr/libexec/PlistBuddy -c 'Print :CFBundleExecutable' "$app/Info.plist")"
[[ -f "$app/Frameworks/Endcord.dylib" ]]
otool -L "$app/$exe" > "$work/loads.txt"
grep -q 'Endcord.dylib' "$work/loads.txt"
# Screen sharing is not claimed for this packaging variant; extensions need separate provisioning.
mv "$work/OraculoX.ipa" "$output"
shasum -a 256 "$output" > "$output.sha256"
echo "IPA preparado para assinatura autorizada no GBox: $output"

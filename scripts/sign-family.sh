#!/usr/bin/env bash
set -euo pipefail
umask 077
if [ "$#" -ne 4 ]; then
  echo "Usage: sign-family.sh unsigned.apk keystore.p12 password-file output.apk" >&2
  exit 2
fi
test ! -e "$4"
expected=dbf5df24546d400e2612755cc07925e83eaa2e73421e125fcac2468508003e9b
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
aapt dump badging "$1" > "$work/info"
grep -F "package: name='uk.homecinema.launcher.stable.family'" "$work/info"
aapt dump xmltree "$1" AndroidManifest.xml > "$work/manifest"
if grep -Ei 'AccessibilityService|BIND_ACCESSIBILITY_SERVICE|ProfileService|android:debuggable' "$work/manifest"; then exit 1; fi
zipalign -c 4 "$1"
apksigner sign --ks "$2" --ks-key-alias halo-family --ks-pass "file:$3" \
  --v4-signing-enabled false --out "$work/signed.apk" "$1"
apksigner verify --verbose --print-certs "$work/signed.apk" > "$work/report"
grep -Fx "Signer #1 certificate SHA-256 digest: $expected" "$work/report"
grep -Fx "Number of signers: 1" "$work/report"
cp -n "$work/signed.apk" "$4"

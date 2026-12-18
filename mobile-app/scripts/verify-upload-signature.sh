#!/usr/bin/env bash
# Fails unless every given AAB/APK is signed by the pinned upload key
# (android/upload-cert.sha256 — a public fingerprint, not a secret). Catches a
# debug-signed or unsigned build before it reaches a release or Play.
#   usage: verify-upload-signature.sh <file.aab|file.apk>...
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
want="$(tr -d '[:space:]' < "$here/../android/upload-cert.sha256" | tr '[:lower:]' '[:upper:]')"
[ "${#want}" -eq 95 ] || { echo "::error::Bad pin in android/upload-cert.sha256"; exit 1; }

cert_of() {
  case "$1" in
    *.aab) keytool -printcert -jarfile "$1" \
             | sed -n 's/^[[:space:]]*SHA256: //p' ;;  # >1 signer -> no match
    *.apk) local apksigner
           apksigner="$(ls -d "${ANDROID_HOME:?ANDROID_HOME not set}"/build-tools/*/apksigner | sort -V | tail -n1)"
           # Prefix varies by apksigner version ("Signer #1 ..." / "Signer (minSdk...) ...");
           # sort -u folds repeats of one cert, so two different signers -> no match.
           "$apksigner" verify --print-certs "$1" \
             | grep -oE 'certificate SHA-256 digest: [0-9a-fA-F]{64}' | awk '{print $NF}' | sort -u \
             | tr '[:lower:]' '[:upper:]' | sed 's/../&:/g; s/:$//' ;;
    *) echo "::error::Not an AAB or APK: $1" >&2; return 1 ;;
  esac
}

[ "$#" -gt 0 ] || { echo "::error::No files given"; exit 1; }
for f in "$@"; do
  [ -f "$f" ] || { echo "::error::Missing build output: $f"; exit 1; }
  got="$(cert_of "$f")" || { echo "::error::Could not read the signer of $f (unsigned, or tool failure)"; exit 1; }
  if [ "$got" != "$want" ]; then
    echo "::error::$f is not signed with the upload key. Expected $want, got ${got:-no signature}"
    exit 1
  fi
  echo "OK upload-key signature: $f"
done

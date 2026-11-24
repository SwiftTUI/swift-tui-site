#!/usr/bin/env bash
set -euo pipefail

site_root="$(cd "$(dirname "$0")/.." && pwd)"
site_version="$(tr -d '[:space:]' < "$site_root/.swift-version")"

install_sdk() {
  local version="$1" checksum
  case "$version" in
    6.4.0) checksum="f07b7be3c586d92d7a07051fc6d303b87ebea67eadc40640ba59d5a8b79aa86d" ;;
    6.4.3) checksum="5f24408dc9737ce4cb23b7e3ed4306cabfa02cc02f22ab260b14579b955d4b12" ;;
    *) echo "No pinned WASI SDK checksum for Swift $version" >&2; return 1 ;;
  esac
  swiftly install --assume-yes "$version"
  local sdk="swift-${version}-RELEASE_wasm"
  if ! swiftly run "+$version" swift sdk list | grep -Fx "$sdk" >/dev/null; then
    swiftly run "+$version" swift sdk install \
      "https://download.swift.org/swift-${version}-release/wasm-sdk/swift-${version}-RELEASE/${sdk}.artifactbundle.tar.gz" \
      --checksum "$checksum"
  fi
}

install_sdk "$site_version"
# Charts and TerminalView 0.22.0 build their DocC archives with Swift 6.4.0.
# An explicit counter preview may also select the 0.22.0 WASI application.
if [[ "$site_version" != 6.4.0 ]]; then
  if [[ -n "${SWIFTTUI_COUNTER_DEMO_REF:-}" ]]; then
    install_sdk 6.4.0
  else
    swiftly install --assume-yes 6.4.0
  fi
fi

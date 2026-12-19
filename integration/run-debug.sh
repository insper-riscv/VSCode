#!/bin/bash
# Depura um programa C, um C++ e um Rust dentro do VS Code, com GDB no Spike.
# Roda como root num container da imagem ci-elf, que traz o riscv-tools, o
# GCC, o Rust, o Spike e o OpenOCD. O VS Code, a extensão C/C++ e um servidor
# X virtual são baixados aqui.
# Uso: integration/run-debug.sh [pasta de trabalho]
set -euo pipefail

repo="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
work="$(realpath -m "${1:-$(mktemp -d)}")"
readonly repo work
readonly CODE_API=https://update.code.visualstudio.com/api/update/linux-x64
readonly PACKAGES=(xvfb xauth libgtk-3-0t64 libnss3 libasound2t64 libgbm1)
readonly CODE_FLAGS=(--no-sandbox "--user-data-dir=${work}/user"
  "--extensions-dir=${work}/extensions")

# Baixa o VS Code estável em $work/code e confere o SHA-256 publicado.
fetch_code() {
  local release url hash
  release="$(curl --proto '=https' -fsSL "${CODE_API}/stable/latest")"
  url="$(grep -o '"url":"[^"]*"' <<<"${release}" | cut -d'"' -f4)"
  hash="$(grep -o '"sha256hash":"[^"]*"' <<<"${release}" | cut -d'"' -f4)"
  curl --proto '=https' -fsSL -o "${work}/code.tar.gz" "${url}"
  echo "${hash}  ${work}/code.tar.gz" | sha256sum --check --quiet
  mkdir -p "${work}/code"
  tar -xzf "${work}/code.tar.gz" -C "${work}/code" --strip-components=1
}

# Depura o programa de uma linguagem e confere o que o depurador mostrou.
# Argumentos: a linguagem (c, cpp ou rust) e a extensão do fonte.
debug_program() {
  local language="$1" extension="$2"
  local project="${work}/debug-ci" app="${work}/debug-ci/apps/$1-debug"
  local source="src/main.${extension}" breaks
  "${project}/hardware/Platform/sdk/scripts/rv32-new" "${language}" "${app}"
  cp "${repo}/integration/programs/main.${extension}" "${app}/${source}"
  echo 'from the host' >"${app}/input.txt"
  # As linhas de parada são as marcadas com PARADA no fonte.
  breaks="$(grep -n 'PARADA' "${app}/${source}" | cut -d: -f1 | paste -sd,)"

  RV32_DEBUG_SDK="${project}/hardware/Platform/sdk" \
    RV32_DEBUG_BREAKS="${source}:${breaks}" \
    RV32_DEBUG_EXPECT="${repo}/integration/programs/${language}.json" \
    RV32_DEBUG_RESULT="${work}/${language}.json" \
    timeout 900 xvfb-run -a "${work}/code/code" "${CODE_FLAGS[@]}" \
    --disable-gpu --disable-workspace-trust \
    "--extensionDevelopmentPath=${repo}" \
    "--extensionTestsPath=${repo}/integration/debug-host.js" "${app}"
  grep -q '"passed": true' "${work}/${language}.json"
  echo "OK: depuração de ${language}"
}

main() {
  mkdir -p "${work}"
  apt-get update -qq
  DEBIAN_FRONTEND=noninteractive apt-get install -y -qq \
    --no-install-recommends "${PACKAGES[@]}" >/dev/null
  fetch_code
  "${work}/code/bin/code" "${CODE_FLAGS[@]}" \
    --install-extension ms-vscode.cpptools
  riscv-tools new-project --new 'Debug CI' --target simulation --dir "${work}"
  debug_program c c
  debug_program cpp cpp
  debug_program rust rs
}

main

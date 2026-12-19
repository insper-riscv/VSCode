# Desenvolvimento

🌐 [Português](../pt-br/development.md) · [English](../en/development.md)

O VSIX é o pacote que o VS Code instala. A pasta `install/` guarda a cópia que os usuários instalam.

## 1. Testar e empacotar

```bash
npm ci
npm test
npm run package
```

O pacote sai em `dist/rv32-development-<versão>.vsix`. A cópia `install/rv32-development.vsix` precisa ter o mesmo conteúdo. Depois de mudar qualquer arquivo empacotado, inclusive o README e o changelog, copie o pacote novo para `install/`. Para conferir a cópia depois de empacotar, rode `uv run --no-project scripts/check_vsix.py`.

## 2. Depuração dentro do VS Code

O `integration/debug-host.js` depura um programa com o VS Code e a extensão C/C++ de verdade. O workspace é a pasta do programa, num ambiente com o `riscv-tools` 2.9.0.

```bash
RV32_DEBUG_SDK=<projeto>/hardware/Platform/sdk RV32_DEBUG_BREAKS=src/main.c:4,14 \
  RV32_DEBUG_RESULT=/tmp/debug.json code --extensionDevelopmentPath="$PWD" \
  --extensionTestsPath="$PWD/integration/debug-host.js" <projeto>/apps/meu-programa
```

## 3. Checks do CI

| Check | O que confere |
| :--- | :--- |
| `JavaScript: Test` | Sintaxe e testes |
| `Extension: Package` | O empacotamento e a cópia de `install/` |
| `Python: Lint` | O guia de Python sobre `scripts/` |
| `C: Lint` | O guia de C sobre o modelo em C |

---

Copyright 2026 Insper. Licenciado sob a [Apache License, Version 2.0](../../LICENSE).

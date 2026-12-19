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

O `integration/run-debug.sh` depura um programa em C, um em C++ e um em Rust com o VS Code, a extensão C/C++ e o GDB no Spike. Ele confere as paradas, a pilha, as variáveis e a leitura de um arquivo do computador. A saída do console não é conferida.

O script instala pacotes, então roda como root num container:

```bash
docker run --rm -v "$PWD":/repo:ro ghcr.io/insper-riscv/ci-elf:latest /repo/integration/run-debug.sh
```

## 3. Checks do CI

| Check | O que confere |
| :--- | :--- |
| `JavaScript: Test` | Sintaxe e testes |
| `Extension: Package` | O empacotamento e a cópia de `install/` |
| `Extension: Debug` | A depuração de C, C++ e Rust dentro do VS Code, com GDB no Spike |
| `Python: Lint` | O guia de Python sobre `scripts/` |
| `C: Lint` | O guia de C sobre o modelo em C |

---

Copyright 2026 Insper. Licenciado sob a [Apache License, Version 2.0](../../LICENSE).

# Servidores de linguagem

🌐 [Português](../pt-br/language-servers.md) · [English](../en/language-servers.md)

O programa em C ou C++ usa o clangd, e o programa em Rust usa o rust-analyzer. Os dois rodam dentro do Dev Container do programa.

## 1. Instalação

| Peça | Quando é instalada |
| :--- | :--- |
| clangd | Na criação do container |
| `rust-src` e `rust-analyzer` da toolchain Rust | Na preparação de um programa em Rust |
| Extensões clangd e rust-analyzer do VS Code | Pelo `devcontainer.json` do programa |

## 2. Configuração

**RV32: Prepare Project** grava a configuração de análise do programa.

| Arquivo ou chave | Conteúdo |
| :--- | :--- |
| `.rv32/compile_commands.json` | Fontes em C e C++ do programa e drivers gerados, com o compilador e os cabeçalhos do projeto |
| `.vscode/settings.json` | Chaves do clangd e, em Rust, do rust-analyzer, com o alvo do núcleo |
| `C_Cpp.intelliSenseEngine` | `disabled`, para não duplicar diagnósticos |

As outras chaves do `settings.json` ficam como estão. A primeira versão de um arquivo alterado fica em `.rv32/editor.before/`.

Depois de mudar a plataforma do projeto, rode **RV32: Prepare Project** de novo. Se o editor continuar com a análise antiga, rode **Developer: Reload Window**.

---

Copyright 2026 Insper. Licenciado sob a [Apache License, Version 2.0](../../LICENSE).

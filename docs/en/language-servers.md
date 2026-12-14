# Language servers

🌐 [Português](../pt-br/language-servers.md) · [English](../en/language-servers.md)

A C or C++ program uses clangd, and a Rust program uses rust-analyzer. Both run inside the Dev Container of the program.

## 1. Installation

| Piece | When it is installed |
| :--- | :--- |
| clangd | When the container is created |
| `rust-src` and `rust-analyzer` of the Rust toolchain | When a Rust program is prepared |
| clangd and rust-analyzer VS Code extensions | By the `devcontainer.json` of the program |

## 2. Configuration

**RV32: Prepare Project** writes the analysis configuration of the program.

| File or key | Content |
| :--- | :--- |
| `.rv32/compile_commands.json` | C and C++ sources of the program and generated drivers, with the compiler and headers of the project |
| `.vscode/settings.json` | Keys of clangd and, in Rust, of rust-analyzer, with the target of the core |
| `C_Cpp.intelliSenseEngine` | `disabled`, to avoid duplicate diagnostics |

The other keys of `settings.json` stay as they are. The first version of a changed file goes to `.rv32/editor.before/`.

After changing the platform of the project, run **RV32: Prepare Project** again. If the editor keeps the old analysis, run **Developer: Reload Window**.

---

Copyright 2026 Insper. Licensed under the [Apache License, Version 2.0](../../LICENSE).

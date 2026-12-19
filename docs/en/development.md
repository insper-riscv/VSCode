# Development

🌐 [Português](../pt-br/development.md) · [English](../en/development.md)

The VSIX is the package that VS Code installs. The `install/` folder keeps the copy that users install.

## 1. Test and package

```bash
npm ci
npm test
npm run package
```

The package is `dist/rv32-development-<version>.vsix`. The copy `install/rv32-development.vsix` must have the same content. After changing any packaged file, the README and the changelog included, copy the new package to `install/`. To check the copy after packaging, run `uv run --no-project scripts/check_vsix.py`.

## 2. Debugging inside VS Code

`integration/run-debug.sh` debugs a C, a C++ and a Rust program with VS Code, the C/C++ extension and GDB on Spike. It checks the stops, the stack, the variables and the reading of a host file. The console output is not checked.

The script installs packages, so it runs as root in a container:

```bash
docker run --rm -v "$PWD":/repo:ro ghcr.io/insper-riscv/ci-elf:latest /repo/integration/run-debug.sh
```

## 3. CI checks

| Check | What it checks |
| :--- | :--- |
| `JavaScript: Test` | Syntax and tests |
| `Extension: Package` | Packaging and the copy in `install/` |
| `Extension: Debug` | Debugging C, C++ and Rust inside VS Code, with GDB on Spike |
| `Python: Lint` | The Python guide over `scripts/` |
| `C: Lint` | The C guide over the C template |

---

Copyright 2026 Insper. Licensed under the [Apache License, Version 2.0](../../LICENSE).

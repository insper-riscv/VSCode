# Desenvolvimento

🌐 [Português](../pt-br/development.md) · [English](../en/development.md)

O VSIX é o pacote que o VS Code instala. A pasta `install/` guarda a cópia que os usuários instalam.

## 1. Testar e empacotar

```bash
npm ci
npm test
npm run package
```

O pacote sai em `dist/rv32-development-<versão>.vsix`. A cópia `install/rv32-development.vsix` precisa ter o mesmo conteúdo. Depois de mudar qualquer arquivo empacotado, inclusive o README, copie o pacote novo para `install/`. Para conferir a cópia depois de empacotar, rode `uv run --no-project scripts/check_vsix.py`.

## 2. Checks do CI

| Check | O que confere |
| :--- | :--- |
| `JavaScript: Test` | Sintaxe e testes |
| `Extension: Package` | O empacotamento e a cópia de `install/` |
| `Python: Lint` | O guia de Python sobre `scripts/` |
| `C: Lint` | O guia de C sobre o modelo em C |

---

Copyright 2026 Insper. Licenciado sob a [Apache License, Version 2.0](../../LICENSE).

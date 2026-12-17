# Projeto e programa

🌐 [Português](../pt-br/project.md) · [English](../en/project.md)

Um projeto é a pasta criada pelo `riscv-tools new-project`, com o hardware em `hardware/`. Um programa é uma pasta dentro dele com um arquivo `rv32.toml`. O SDK são os comandos de `hardware/Platform/sdk`, do repositório Platform.

## 1. Requisitos

| Item | Uso |
| :--- | :--- |
| Linux, Docker e VS Code | Editor e containers |
| Extensão Dev Containers da Microsoft | Abrir o programa no container |
| Imagem `ghcr.io/insper-riscv/dev_tools:latest` | Ferramentas de compilação, simulação e Spike |
| Quartus 25.1std com suporte à placa e USB-Blaster | Só para gravar a FPGA |
| Acesso à internet | Primeira preparação do projeto e do container |

## 2. Criar um projeto e um programa

1. Na pasta onde o projeto vai ficar, crie o projeto com o [`riscv-tools new-project`](https://github.com/insper-riscv/Tools/blob/main/docs/pt-br/modules/new_project.md). O exemplo cria um projeto simulado.

   ```bash
   docker run --rm --user "$(id -u):$(id -g)" -e HOME=/w/.home \
     -v "$PWD":/w -w /w ghcr.io/insper-riscv/dev_tools:latest \
     riscv-tools new-project --new "Meu Projeto" --target simulation
   ```

   Para um projeto de placa, troque `--target simulation` por `--board`, por exemplo `--board de0-cv --peripherals clint,plic,leds`.

2. Crie o programa dentro do projeto com o `rv32-new`, que aceita `c`, `cpp` e `rust`.

   ```bash
   docker run --rm --user "$(id -u):$(id -g)" -e HOME=/w/.home \
     -v "$PWD/meu-projeto":/w -w /w ghcr.io/insper-riscv/dev_tools:latest \
     hardware/Platform/sdk/scripts/rv32-new c apps/meu-programa
   ```

3. Se for gravar a placa, defina `RV32_QUARTUS_DIR` com a pasta `25.1std` do Quartus do computador antes de abrir o VS Code.

   ```bash
   export RV32_QUARTUS_DIR=/opt/altera_lite/25.1std
   ```

4. Abra a pasta do programa no VS Code e rode **Dev Containers: Reopen in Container**.

## 3. Instalar a extensão

A preparação do container instala a extensão e roda o `setup` do SDK. Se o editor não mostrar os comandos `RV32:`, rode **Developer: Reload Window**.

Para instalar à mão, use **Extensions: Install from VSIX...** com o [VSIX do repositório](../../install/rv32-development.vsix), ou o terminal.

```bash
code --install-extension install/rv32-development.vsix --force
```

## 4. Acesso por SSH

1. Instale a extensão Remote - SSH da Microsoft no seu computador e conecte no computador do laboratório.
2. Crie o projeto e o programa nesse computador, como na seção 2.
3. Na janela SSH, rode **Dev Containers: Reopen in Container**.

Docker, Quartus e USB-Blaster ficam no computador do laboratório. Em máquina compartilhada, combine o uso da placa. Com várias placas do mesmo chip, defina `jtag_hardware` no `rv32.toml` com o nome do cabo.

---

Copyright 2026 Insper. Licenciado sob a [Apache License, Version 2.0](../../LICENSE).

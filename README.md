# Insper RISC-V Live

🌐 [Português](README.md) · [English](README.en.md)

Extensão do VS Code que compila, simula e roda na FPGA os programas em C, C++ e Rust do processador RV32 do Insper. Os comandos da extensão chamam o SDK do repositório [Platform](https://github.com/insper-riscv/Platform/tree/main/sdk), que fica em `hardware/Platform/sdk` dentro de cada projeto.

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

   Para um projeto de placa, troque `--target simulation` por `--board`, por exemplo `--board de0-cv --peripherals clint,plic,ledr`.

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

A preparação do container instala esta extensão e roda o `setup` do SDK. Se o editor não mostrar os comandos `RV32:`, rode **Developer: Reload Window**.

Para instalar a extensão à mão, use **Extensions: Install from VSIX...** com o [VSIX do repositório](install/rv32-development.vsix), ou o terminal.

```bash
code --install-extension install/rv32-development.vsix --force
```

## 3. Botões e comandos

Os botões do editor aparecem em arquivos `.c` e `.rs` de uma pasta com `rv32.toml`. Em C++, use a paleta de comandos.

| Botão ou comando `RV32:` | Comando do SDK | Onde vale |
| :--- | :--- | :--- |
| **Simulate** (botão) | `simulate` | Projeto simulado ou ASIC |
| **Program FPGA** (botão) | `fpga --mode full`, que sintetiza, grava a placa e roda | Projeto de placa |
| **Fast Update FPGA** (botão) | `fpga --mode fast`, que carrega só o programa na placa já gravada | Projeto de placa |
| **FPGA Reuse Existing SOF** | `fpga --mode reprogram`, que grava o `.sof` já sintetizado e roda | Projeto de placa |
| **Read FPGA stdout** | `stdout` | Projeto de placa |
| **Prepare Project** | `setup` | Todo projeto |
| **Check Environment** | `doctor` | Todo projeto |
| **Refresh Peripheral Drivers** | `drivers` | Todo projeto |

Os comandos `build` e `spike` estão nas tarefas do projeto (**Terminal: Run Task**). Cada comando salva os arquivos antes de rodar, e a extensão não inicia um comando com outro em execução.

O terminal mostra só a saída do programa. Os diagnósticos ficam em `logs/rv32/`, e **RV32: Toggle Debug Output** os mostra no terminal.

O modo `fast` não confere qual bitstream está na placa. Use **Program FPGA** depois de ligar a placa, de mudar o hardware ou de outro programa gravá-la.

As chaves do `rv32.toml`, os drivers e os exemplos estão no [guia do SDK](https://github.com/insper-riscv/Platform/blob/main/sdk/README.md).

## 4. Criação de programas pela extensão

Crie programas com o `rv32-new`. O SDK recusa o `rv32.toml` dos comandos abaixo, porque ele tem a chave `platform`, e o Dev Container deles aponta uma imagem que não existe no registro.

1. **RV32: Create New C Project**
2. **RV32: Create New Rust Project**
3. **RV32: Add C Infrastructure to Current Folder**
4. **RV32: Add Rust Infrastructure to Current Folder**

## 5. Configurações

| Chave | Efeito | Padrão |
| :--- | :--- | :--- |
| `rv32.sdkPath` | Pasta do SDK, a que contém `scripts/rv32-project` | Vazio, que no Dev Container vale `/opt/rv32-sdk` |
| `rv32.debug` | Mostra comandos e diagnósticos no terminal | `false` |
| `rv32.openCreatedProjectInNewWindow` | Abre em nova janela o projeto criado pela extensão | `true` |

## 6. Acesso por SSH

1. Instale a extensão Remote - SSH da Microsoft no seu computador e conecte no computador do laboratório.
2. Crie o projeto e o programa nesse computador, como na seção 2.
3. Na janela SSH, rode **Dev Containers: Reopen in Container**.

Docker, Quartus e USB-Blaster ficam no computador do laboratório. Em máquina compartilhada, combine o uso da placa. Com várias placas do mesmo chip, defina `jtag_hardware` no `rv32.toml` com o nome do cabo.

## 7. Servidores de linguagem

C e C++ usam o clangd e Rust usa o rust-analyzer. Veja [Servidores de linguagem](docs/language-servers.md).

## 8. Desenvolver e empacotar

```bash
npm ci
npm test
npm run package
```

O pacote sai em `dist/rv32-development-<versão>.vsix`. A cópia de instalação é `install/rv32-development.vsix`, que precisa ter o mesmo conteúdo do pacote. Depois de mudar qualquer arquivo empacotado, inclusive este README, copie o pacote novo para `install/`.

| Check do CI | O que confere |
| :--- | :--- |
| `JavaScript: Test` | Sintaxe e testes |
| `Extension: Package` | O empacotamento e a cópia de `install/` |
| `Python: Lint` | O guia de Python sobre `scripts/` |
| `C: Lint` | O guia de C sobre o modelo em C |

---

Copyright 2026 Insper. Licenciado sob a [Apache License, Version 2.0](LICENSE).

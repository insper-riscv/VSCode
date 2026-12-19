# Insper RISC-V Live

🌐 [Português](README.md) · [English](README.en.md)

Extensão do VS Code que compila, simula, depura e roda na FPGA programas em C, C++ e Rust no processador RV32 do Insper.

## 1. O que há na extensão

Os comandos chamam o SDK do [Platform](https://github.com/insper-riscv/Platform/tree/main/sdk), que acompanha cada projeto em `hardware/Platform/sdk`.

### 1.1. Botões do editor

| Botão | O que faz |
| :--- | :--- |
| **Simulate** | Roda o programa na simulação e mostra a saída. |
| **Program FPGA** | Sintetiza o hardware, grava a placa e roda o programa. |
| **Fast Update FPGA** | Carrega só o programa na placa já gravada. |
| **Debug Program** | Depura o programa no Spike, o simulador de referência, com console e arquivos do computador. |

Os botões aparecem em arquivos C, C++ e Rust de uma pasta com `rv32.toml`.

### 1.2. Comandos `RV32:` da paleta

| Comando | O que faz |
| :--- | :--- |
| **Prepare Project** | Gera os drivers, configura o editor e confere o ambiente. |
| **Check Environment** | Confere as ferramentas e a plataforma do projeto. |
| **Refresh Peripheral Drivers** | Gera de novo os drivers depois de mudar a plataforma. |
| **FPGA Reuse Existing SOF** | Grava o bitstream já sintetizado e roda o programa. |
| **Read FPGA stdout** | Lê da placa a saída do programa. |

## 2. Como usar

É preciso Linux com Docker, VS Code e a extensão Dev Containers. A placa também exige o Quartus 25.1std.

1. Crie um projeto simulado.

   ```bash
   docker run --rm --user "$(id -u):$(id -g)" -e HOME=/w/.home \
     -v "$PWD":/w -w /w ghcr.io/insper-riscv/dev_tools:latest \
     riscv-tools new-project --new "Meu Projeto" --target simulation
   ```

2. Crie um programa em `c`, `cpp` ou `rust` dentro dele.

   ```bash
   docker run --rm --user "$(id -u):$(id -g)" -e HOME=/w/.home \
     -v "$PWD/meu-projeto":/w -w /w ghcr.io/insper-riscv/dev_tools:latest \
     hardware/Platform/sdk/scripts/rv32-new c apps/meu-programa
   ```

3. Abra `meu-projeto/apps/meu-programa` no VS Code e rode **Dev Containers: Reopen in Container**.

A preparação do container instala a extensão. O [guia do projeto](docs/pt-br/project.md) cobre placa, SSH e instalação à mão.

## 3. Como testar a extensão

```bash
npm ci
npm test
npm run package
```

## 4. Por onde começar

| Quero | Leia |
| :--- | :--- |
| Criar um projeto de placa ou usar por SSH | [Projeto e programa](docs/pt-br/project.md) |
| Entender cada botão, comando e configuração | [Comandos e configurações](docs/pt-br/commands.md) |
| Programar em C, C++ ou Rust | [Guia do SDK](https://github.com/insper-riscv/Platform/blob/main/sdk/README.md) |
| Mudar e empacotar a extensão | [Desenvolvimento](docs/pt-br/development.md) |
| Ver todos os documentos | [Índice](docs/pt-br/README.md) |

## 5. Licença

[Apache License, Version 2.0](LICENSE).

---

Copyright 2026 Insper. Licenciado sob a [Apache License, Version 2.0](LICENSE).

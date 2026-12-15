# Comandos e configurações

🌐 [Português](../pt-br/commands.md) · [English](../en/commands.md)

Um programa é uma pasta com um arquivo `rv32.toml`. O SDK são os comandos de `hardware/Platform/sdk`, do repositório Platform, que a extensão chama.

## 1. Botões e comandos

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

## 2. Saída e gravação

O terminal mostra só a saída do programa. Os diagnósticos ficam em `logs/rv32/`, e **RV32: Toggle Debug Output** os mostra no terminal.

O modo `fast` não confere qual bitstream está na placa. Use **Program FPGA** depois de ligar a placa, de mudar o hardware ou de outro programa gravá-la.

As chaves do `rv32.toml`, os drivers e os exemplos estão no [guia do SDK](https://github.com/insper-riscv/Platform/blob/main/sdk/README.md).

## 3. Comandos de criação

Crie programas com o `rv32-new`. O SDK recusa o `rv32.toml` dos comandos abaixo, porque ele tem a chave `platform`, e o Dev Container deles aponta uma imagem que não existe no registro.

1. **RV32: Create New C Project**
2. **RV32: Create New Rust Project**
3. **RV32: Add C Infrastructure to Current Folder**
4. **RV32: Add Rust Infrastructure to Current Folder**

## 4. Configurações

| Chave | Efeito | Padrão |
| :--- | :--- | :--- |
| `rv32.sdkPath` | Pasta do SDK, a que contém `scripts/rv32-project` | Vazio, que no Dev Container vale `/opt/rv32-sdk` |
| `rv32.debug` | Mostra comandos e diagnósticos no terminal | `false` |
| `rv32.openCreatedProjectInNewWindow` | Abre em nova janela o projeto criado pela extensão | `true` |

---

Copyright 2026 Insper. Licenciado sob a [Apache License, Version 2.0](../../LICENSE).

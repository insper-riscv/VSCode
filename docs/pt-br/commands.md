# Comandos e configurações

🌐 [Português](../pt-br/commands.md) · [English](../en/commands.md)

Um programa é uma pasta com um arquivo `rv32.toml`. O SDK são os comandos de `hardware/Platform/sdk`, do repositório Platform, que a extensão chama.

## 1. Botões e comandos

Os botões do editor aparecem em arquivos C, C++ e Rust de uma pasta com `rv32.toml`.

| Botão ou comando `RV32:` | Comando do SDK | Onde vale |
| :--- | :--- | :--- |
| **Simulate** (botão) | `simulate` | Projeto simulado ou ASIC |
| **Debug Program** (botão) ou F5 | Depuração no Spike, da seção 3 | Todo projeto |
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

## 3. Depurar

**RV32: Debug Program**, o botão de depuração ou F5 compilam o programa sem otimização, sobem o Spike e o OpenOCD e abrem o depurador do VS Code. A execução para no começo do `main`, e os pontos de parada, as variáveis e a pilha de chamadas valem em C, C++ e Rust. Ao terminar, o programa fica parado na saída, e encerrar a sessão fecha os servidores.

A depuração precisa do `riscv-tools` 2.9.0 ou mais novo na imagem e da extensão C/C++ da Microsoft, que a extensão oferece instalar. O terminal **RV32 Debug** mostra a compilação e o console do programa.

| Assunto | Na depuração |
| :--- | :--- |
| Console e arquivos | São os do computador, por *semihosting*, e os caminhos relativos partem da pasta do programa |
| Periféricos | O Spike não os tem, e o código compilado vê `RV32_SPIKE`, ou `rv32_spike` em Rust |
| Arquivos em Rust | Precisam do módulo `semihosting`, copiado por `riscv-tools debug-semihosting --out src` |

> [!WARNING]
> Com *semihosting*, o programa depurado lê e escreve arquivos do computador, inclusive por caminho absoluto. Depure só programas em que você confia.

Para uma configuração própria, crie o `.vscode/launch.json`.

```json
{
  "version": "0.2.0",
  "configurations": [
    {
      "type": "rv32",
      "request": "launch",
      "name": "RV32: Debug",
      "project": "${workspaceFolder}",
      "stopAtEntry": true,
      "gdbPort": 3333,
      "jtagPort": 9824
    }
  ]
}
```

Depois de uma depuração, o mesmo ELF abre no terminal, com o `platform.yaml` do projeto.

```bash
riscv-tools debug .rv32/debug/program.elf --platform <projeto>/platform.yaml
```

## 4. Comandos de criação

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

---

Copyright 2026 Insper. Licenciado sob a [Apache License, Version 2.0](../../LICENSE).

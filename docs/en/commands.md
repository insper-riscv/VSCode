# Commands and settings

🌐 [Português](../pt-br/commands.md) · [English](../en/commands.md)

A program is a folder with an `rv32.toml` file. The SDK is the set of commands of `hardware/Platform/sdk`, from the Platform repository, which the extension calls.

## 1. Buttons and commands

The editor buttons appear on C, C++ and Rust files of a folder with `rv32.toml`.

| Button or `RV32:` command | SDK command | Where it applies |
| :--- | :--- | :--- |
| **Simulate** (button) | `simulate` | Simulated or ASIC project |
| **Debug Program** (button) or F5 | Debugging on Spike, of section 3 | Every project |
| **Program FPGA** (button) | `fpga --mode full`, which synthesizes, programs the board and runs | Board project |
| **Fast Update FPGA** (button) | `fpga --mode fast`, which loads only the program onto the programmed board | Board project |
| **FPGA Reuse Existing SOF** | `fpga --mode reprogram`, which programs the synthesized `.sof` and runs | Board project |
| **Read FPGA stdout** | `stdout` | Board project |
| **Prepare Project** | `setup` | Every project |
| **Check Environment** | `doctor` | Every project |
| **Refresh Peripheral Drivers** | `drivers` | Every project |

The `build` and `spike` commands are in the tasks of the project (**Terminal: Run Task**). Each command saves the files before running, and the extension does not start a command while another one runs.

## 2. Output and programming

The terminal shows only the program output. Diagnostics go to `logs/rv32/`, and **RV32: Toggle Debug Output** shows them in the terminal.

The `fast` mode does not check which bitstream is on the board. Use **Program FPGA** after powering the board, after a hardware change or after another program programs it.

The `rv32.toml` keys, the drivers and the examples are in the [SDK guide](https://github.com/insper-riscv/Platform/blob/main/sdk/README.en.md).

## 3. Debug

**RV32: Debug Program**, the debug button or F5 build the program without optimization, start Spike and OpenOCD and open the debugger of VS Code. Execution stops at the start of `main`, and breakpoints, variables and the call stack work in C, C++ and Rust. When it ends, the program stays stopped at the exit, and ending the session closes the servers.

Debugging needs `riscv-tools` 2.9.0 or newer in the image and the Microsoft C/C++ extension, which the extension offers to install. The **RV32 Debug** terminal shows the build and the console of the program.

| Subject | While debugging |
| :--- | :--- |
| Console and files | They are those of the computer, through semihosting, and relative paths start at the program folder |
| Peripherals | Spike has none, and the compiled code sees `RV32_SPIKE`, or `rv32_spike` in Rust |
| Files in Rust | They need the `semihosting` module, copied by `riscv-tools debug-semihosting --out src` |

> [!WARNING]
> With semihosting, the debugged program reads and writes files of the computer, absolute paths included. Only debug programs you trust.

For a configuration of your own, create `.vscode/launch.json`.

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

After one debug session, the same ELF opens in the terminal, with the `platform.yaml` of the project.

```bash
riscv-tools debug .rv32/debug/program.elf --platform <project>/platform.yaml
```

## 4. Creation commands

Create programs with `rv32-new`. The SDK refuses the `rv32.toml` of the commands below, because it has the `platform` key, and their Dev Container points to an image that does not exist in the registry.

1. **RV32: Create New C Project**
2. **RV32: Create New Rust Project**
3. **RV32: Add C Infrastructure to Current Folder**
4. **RV32: Add Rust Infrastructure to Current Folder**

## 5. Settings

| Key | Effect | Default |
| :--- | :--- | :--- |
| `rv32.sdkPath` | SDK folder, the one that holds `scripts/rv32-project` | Empty, which in the Dev Container means `/opt/rv32-sdk` |
| `rv32.debug` | Shows commands and diagnostics in the terminal | `false` |
| `rv32.openCreatedProjectInNewWindow` | Opens in a new window the project created by the extension | `true` |

---

Copyright 2026 Insper. Licensed under the [Apache License, Version 2.0](../../LICENSE).

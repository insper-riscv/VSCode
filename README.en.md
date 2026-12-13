# Insper RISC-V Live

🌐 [Português](README.md) · [English](README.en.md)

VS Code extension that builds, simulates and runs on the FPGA the C, C++ and Rust programs of the Insper RV32 processor. The extension commands call the SDK of the [Platform](https://github.com/insper-riscv/Platform/tree/main/sdk) repository, which sits in `hardware/Platform/sdk` inside each project.

## 1. Requirements

| Item | Use |
| :--- | :--- |
| Linux, Docker and VS Code | Editor and containers |
| Dev Containers extension by Microsoft | Open the program in the container |
| Image `ghcr.io/insper-riscv/dev_tools:latest` | Build, simulation and Spike tools |
| Quartus 25.1std with support for the board and USB-Blaster | Only to program the FPGA |
| Internet access | First preparation of the project and of the container |

## 2. Create a project and a program

1. In the folder that will hold the project, create it with [`riscv-tools new-project`](https://github.com/insper-riscv/Tools/blob/main/docs/en/modules/new_project.md). The example creates a simulated project.

   ```bash
   docker run --rm --user "$(id -u):$(id -g)" -e HOME=/w/.home \
     -v "$PWD":/w -w /w ghcr.io/insper-riscv/dev_tools:latest \
     riscv-tools new-project --new "Meu Projeto" --target simulation
   ```

   For a board project, replace `--target simulation` with `--board`, for example `--board de0-cv --peripherals clint,plic,ledr`.

2. Create the program inside the project with `rv32-new`, which accepts `c`, `cpp` and `rust`.

   ```bash
   docker run --rm --user "$(id -u):$(id -g)" -e HOME=/w/.home \
     -v "$PWD/meu-projeto":/w -w /w ghcr.io/insper-riscv/dev_tools:latest \
     hardware/Platform/sdk/scripts/rv32-new c apps/my-program
   ```

3. To program the board, set `RV32_QUARTUS_DIR` to the `25.1std` folder of the computer's Quartus before opening VS Code.

   ```bash
   export RV32_QUARTUS_DIR=/opt/altera_lite/25.1std
   ```

4. Open the program folder in VS Code and run **Dev Containers: Reopen in Container**.

The container preparation installs this extension and runs the SDK `setup`. If the editor does not show the `RV32:` commands, run **Developer: Reload Window**.

To install the extension by hand, use **Extensions: Install from VSIX...** with the [VSIX of the repository](install/rv32-development.vsix), or the terminal.

```bash
code --install-extension install/rv32-development.vsix --force
```

## 3. Buttons and commands

The editor buttons appear on `.c` and `.rs` files of a folder with `rv32.toml`. In C++, use the Command Palette.

| Button or `RV32:` command | SDK command | Where it applies |
| :--- | :--- | :--- |
| **Simulate** (button) | `simulate` | Simulated or ASIC project |
| **Program FPGA** (button) | `fpga --mode full`, which synthesizes, programs the board and runs | Board project |
| **Fast Update FPGA** (button) | `fpga --mode fast`, which loads only the program onto the programmed board | Board project |
| **FPGA Reuse Existing SOF** | `fpga --mode reprogram`, which programs the synthesized `.sof` and runs | Board project |
| **Read FPGA stdout** | `stdout` | Board project |
| **Prepare Project** | `setup` | Every project |
| **Check Environment** | `doctor` | Every project |
| **Refresh Peripheral Drivers** | `drivers` | Every project |

The `build` and `spike` commands are in the tasks of the project (**Terminal: Run Task**). Each command saves the files before running, and the extension does not start a command while another one runs.

The terminal shows only the program output. Diagnostics go to `logs/rv32/`, and **RV32: Toggle Debug Output** shows them in the terminal.

The `fast` mode does not check which bitstream is on the board. Use **Program FPGA** after powering the board, after a hardware change or after another program programs it.

The `rv32.toml` keys, the drivers and the examples are in the [SDK guide](https://github.com/insper-riscv/Platform/blob/main/sdk/README.en.md).

## 4. Program creation by the extension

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

## 6. Access over SSH

1. Install the Remote - SSH extension by Microsoft on your computer and connect to the lab computer.
2. Create the project and the program on that computer, as in section 2.
3. In the SSH window, run **Dev Containers: Reopen in Container**.

Docker, Quartus and USB-Blaster stay on the lab computer. On a shared machine, coordinate the use of the board. With several boards of the same chip, set `jtag_hardware` in `rv32.toml` to the cable name.

## 7. Language servers

C and C++ use clangd and Rust uses rust-analyzer. See [Language servers](docs/language-servers.en.md).

## 8. Develop and package

```bash
npm ci
npm test
npm run package
```

The package is `dist/rv32-development-<version>.vsix`. The installation copy is `install/rv32-development.vsix`, which must have the same content as the package. After changing any packaged file, this README included, copy the new package to `install/`.

| CI check | What it checks |
| :--- | :--- |
| `JavaScript: Test` | Syntax and tests |
| `Extension: Package` | Packaging and the copy in `install/` |
| `Python: Lint` | The Python guide over `scripts/` |
| `C: Lint` | The C guide over the C template |

---

Copyright 2026 Insper. Licensed under the [Apache License, Version 2.0](LICENSE).

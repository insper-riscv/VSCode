# Project and program

🌐 [Português](../pt-br/project.md) · [English](../en/project.md)

A project is the folder created by `riscv-tools new-project`, with the hardware in `hardware/`. A program is a folder inside it with an `rv32.toml` file. The SDK is the set of commands of `hardware/Platform/sdk`, from the Platform repository.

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

## 3. Install the extension

The container preparation installs the extension and runs the SDK `setup`. If the editor does not show the `RV32:` commands, run **Developer: Reload Window**.

To install it by hand, use **Extensions: Install from VSIX...** with the [VSIX of the repository](../../install/rv32-development.vsix), or the terminal.

```bash
code --install-extension install/rv32-development.vsix --force
```

## 4. Access over SSH

1. Install the Remote - SSH extension by Microsoft on your computer and connect to the lab computer.
2. Create the project and the program on that computer, as in section 2.
3. In the SSH window, run **Dev Containers: Reopen in Container**.

Docker, Quartus and USB-Blaster stay on the lab computer. On a shared machine, coordinate the use of the board. With several boards of the same chip, set `jtag_hardware` in `rv32.toml` to the cable name.

---

Copyright 2026 Insper. Licensed under the [Apache License, Version 2.0](../../LICENSE).

# Insper RISC-V Live

🌐 [Português](README.md) · [English](README.en.md)

VS Code extension that builds, simulates, debugs and runs on the FPGA C, C++ and Rust programs on the Insper RV32 processor.

## 1. What the extension has

The commands call the SDK of [Platform](https://github.com/insper-riscv/Platform/tree/main/sdk), which comes with each project in `hardware/Platform/sdk`.

### 1.1. Editor buttons

| Button | What it does |
| :--- | :--- |
| **Simulate** | Runs the program in simulation and shows its output. |
| **Program FPGA** | Synthesizes the hardware, programs the board and runs the program. |
| **Fast Update FPGA** | Loads only the program onto the board already programmed. |
| **Debug Program** | Debugs the program on Spike, the reference simulator, with the console and files of the computer. |

The buttons appear on C, C++ and Rust files of a folder with `rv32.toml`.

### 1.2. `RV32:` commands of the palette

| Command | What it does |
| :--- | :--- |
| **Prepare Project** | Generates the drivers, configures the editor and checks the environment. |
| **Check Environment** | Checks the tools and the platform of the project. |
| **Refresh Peripheral Drivers** | Generates the drivers again after a platform change. |
| **FPGA Reuse Existing SOF** | Programs the already synthesized bitstream and runs the program. |
| **Read FPGA stdout** | Reads the program output from the board. |

## 2. How to use

It needs Linux with Docker, VS Code and the Dev Containers extension. The board also needs Quartus 25.1std.

1. Create a simulated project.

   ```bash
   docker run --rm --user "$(id -u):$(id -g)" -e HOME=/w/.home \
     -v "$PWD":/w -w /w ghcr.io/insper-riscv/dev_tools:latest \
     riscv-tools new-project --new "Meu Projeto" --target simulation
   ```

2. Create a program in `c`, `cpp` or `rust` inside it.

   ```bash
   docker run --rm --user "$(id -u):$(id -g)" -e HOME=/w/.home \
     -v "$PWD/meu-projeto":/w -w /w ghcr.io/insper-riscv/dev_tools:latest \
     hardware/Platform/sdk/scripts/rv32-new c apps/my-program
   ```

3. Open `meu-projeto/apps/my-program` in VS Code and run **Dev Containers: Reopen in Container**.

The container preparation installs the extension. The [project guide](docs/en/project.md) covers boards, SSH and manual installation.

## 3. How to test the extension

```bash
npm ci
npm test
npm run package
```

## 4. Where to start

| I want to | Read |
| :--- | :--- |
| Create a board project or work over SSH | [Project and program](docs/en/project.md) |
| Understand each button, command and setting | [Commands and settings](docs/en/commands.md) |
| Program in C, C++ or Rust | [SDK guide](https://github.com/insper-riscv/Platform/blob/main/sdk/README.en.md) |
| Change and package the extension | [Development](docs/en/development.md) |
| See every document | [Index](docs/en/README.md) |

## 5. License

[Apache License, Version 2.0](LICENSE).

---

Copyright 2026 Insper. Licensed under the [Apache License, Version 2.0](LICENSE).

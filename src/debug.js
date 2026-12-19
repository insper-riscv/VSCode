"use strict";

const childProcess = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");

const builder = require("./build");
const core = require("./core");

// Linha que o `riscv-tools debug --serve` escreve quando o GDB já pode ligar.
const READY = /OpenOCD waits on 127\.0\.0\.1:\d+/;
const GDB_PORT = 3333;
const JTAG_PORT = 9824;

function validPort(value, fallback) {
  if (value === undefined) return fallback;
  if (!Number.isInteger(value) || value < 1 || value > 65535) {
    throw new Error(`Invalid TCP port: ${value}`);
  }
  return value;
}

// Um caminho entre aspas num comando do GDB/MI.
function quoted(file) {
  if (/["\n\r\0]/.test(file)) throw new Error(`Unsupported path: ${file}`);
  return `"${file.replace(/\\/g, "\\\\")}"`;
}

function serverCommand(projectRoot, session, config) {
  return [
    "riscv-tools", "--root", projectRoot, "debug", session.elf,
    "--platform", session.platform,
    "--semihosting-dir", projectRoot,
    "--out", session.out,
    "--gdb-port", String(validPort(config.gdbPort, GDB_PORT)),
    "--jtag-port", String(validPort(config.jtagPort, JTAG_PORT)),
    ...session.scripts.flatMap((script) => ["--gdb-script", script]),
    ...(session.rust ? ["--rust"] : []),
    "--serve"
  ];
}

// A configuração do cppdbg que liga o editor ao servidor já de pé. O gdbinit
// do riscv-tools descreve o mapa, liga ao OpenOCD e grava o programa.
function cppdbgConfiguration(config, session, projectRoot) {
  const commands = [
    // Sem isto os formatadores de tipos, como os do Rust, não valem no editor.
    "-enable-pretty-printing",
    `-file-exec-and-symbols ${quoted(session.elf)}`,
    `-interpreter-exec console ${quoted(`source ${session.gdbinit}`)}`
  ];
  // O `stopAtEntry` do cpptools não para com comandos de lançamento próprios.
  // Em Rust, a entrada é o `main` do crate, e não o invólucro do runtime.
  if (config.stopAtEntry !== false) commands.push(`-break-insert -t ${session.entry}`);
  return {
    type: "cppdbg",
    request: "launch",
    name: config.name,
    program: session.elf,
    cwd: projectRoot,
    MIMode: "gdb",
    // O cpptools não tem RISC-V; "x86" dá a ele um alvo de 32 bits.
    targetArchitecture: "x86",
    miDebuggerPath: session.gdb,
    customLaunchSetupCommands: commands.map((text) => ({ text, ignoreFailures: false })),
    launchCompleteCommand: "exec-continue"
  };
}

// Resolve o nome pelo PATH do processo, como o cppdbg não faz.
function findExecutable(name, searchPath = process.env.PATH || "") {
  if (path.isAbsolute(name)) return name;
  const found = searchPath.split(path.delimiter)
    .map((folder) => path.join(folder, name))
    .find((candidate) => fs.existsSync(candidate));
  if (!found) throw new Error(`${name} not found. Reopen the project in the Dev Container.`);
  return found;
}

function alive(child) {
  return Boolean(child) && child.exitCode === null && child.signalCode === null;
}

// O SIGINT deixa o riscv-tools encerrar o Spike e o OpenOCD que iniciou.
function stop(child) {
  if (alive(child)) child.kill("SIGINT");
}

// Roda um comando, mostrando a linha e a saída; guarda em `track` o processo,
// para o fechamento do terminal poder interrompê-lo.
function runner(write, env, track) {
  return ([command, ...args], options = {}) => new Promise((resolve, reject) => {
    write(`+ ${[command, ...args].join(" ")}\n`);
    const child = childProcess.spawn(command, args, {
      cwd: options.cwd,
      env: options.env || env,
      stdio: ["ignore", "pipe", "pipe"]
    });
    track(child);
    let stdout = "";
    child.stdout.on("data", (chunk) => {
      if (options.capture) stdout += chunk.toString();
      else write(chunk.toString());
    });
    child.stderr.on("data", (chunk) => write(chunk.toString()));
    child.on("error", reject);
    child.on("close", (status) => {
      if (status === 0 || options.check === false) resolve({ status, stdout });
      else {
        write(stdout);
        reject(new Error(`${path.basename(command)} failed. See the "RV32 Debug" terminal.`));
      }
    });
  });
}

// Sobe o servidor de depuração e resolve quando ele aceita o GDB.
function startServer({ command: [command, ...args], env, onOutput }) {
  const child = childProcess.spawn(command, args, { env, stdio: ["ignore", "pipe", "pipe"] });
  const ready = new Promise((resolve, reject) => {
    let tail = "";
    const read = (chunk) => {
      const text = chunk.toString();
      onOutput(text);
      tail = (tail + text).slice(-512);
      if (READY.test(tail)) resolve();
    };
    child.stdout.on("data", read);
    child.stderr.on("data", read);
    child.on("error", reject);
    child.on("exit", (code) => reject(new Error(`The debug server ended (status ${code}).`)));
  });
  return { child, ready };
}

function register(vscode, context, { requireSdkPath, firstWorkspaceFolder, build = builder.build }) {
  // O processo da sessão: um passo da compilação e, depois, o servidor.
  let current;
  let busy = false;
  let terminal;

  // O terminal mostra a compilação e o console do programa (semihosting).
  function openTerminal() {
    terminal?.dispose();
    const output = new vscode.EventEmitter();
    const pending = [];
    let opened = false;
    terminal = vscode.window.createTerminal({
      name: "RV32 Debug",
      pty: {
        onDidWrite: output.event,
        open: () => {
          opened = true;
          pending.splice(0).forEach((text) => output.fire(text));
        },
        close: () => stop(current)
      }
    });
    terminal.show(true);
    return (text) => {
      const line = text.replace(/\r?\n/g, "\r\n");
      if (opened) output.fire(line);
      else pending.push(line);
    };
  }

  // A pasta do programa: `project`, ou a do arquivo aberto.
  function programFolder(folder, config) {
    if (config.project && fs.existsSync(path.join(config.project, "rv32.toml"))) return config.project;
    const root = folder || firstWorkspaceFolder();
    const resource = config.project || vscode.window.activeTextEditor?.document.uri.fsPath;
    return root && core.projectDirectory(resource, root.uri.fsPath);
  }

  async function start(projectRoot, sdk, config) {
    const write = openTerminal();
    const env = { ...process.env, RV32_SDK_ROOT: sdk };
    const run = runner(write, env, (child) => { current = child; });
    const session = await build({ run, sdk, projectRoot, environment: env });
    const server = startServer({
      command: serverCommand(projectRoot, session, config), env, onOutput: write
    });
    current = server.child;
    try {
      await server.ready;
      return cppdbgConfiguration(config, { ...session, gdb: findExecutable(session.gdb) }, projectRoot);
    } catch (error) {
      stop(server.child);
      throw error;
    }
  }

  // O instalador do SDK não traz o pacote da extensão, então ela o oferece.
  async function requireCpptools() {
    const found = vscode.extensions.getExtension("ms-vscode.cpptools");
    if (found) return found;
    const choice = await vscode.window.showErrorMessage(
      "RV32: debugging needs the Microsoft C/C++ extension. Install it and start again.",
      "Install"
    );
    if (choice === "Install") {
      await vscode.commands.executeCommand("workbench.extensions.installExtension", "ms-vscode.cpptools");
    }
    return undefined;
  }

  async function resolve(folder, config) {
    const projectRoot = programFolder(folder, config);
    if (!projectRoot) throw new Error("Open a folder or file of an RV32 program first.");
    if (busy || alive(current)) throw new Error("A debug session is already running.");
    const cpptools = await requireCpptools();
    if (!cpptools) return undefined;
    // Num projeto só em Rust, nada ativou o cpptools antes de a sessão virar `cppdbg`.
    await cpptools.activate();
    const sdk = await requireSdkPath();
    if (!sdk) return undefined;
    if (!await vscode.workspace.saveAll(false)) return undefined;
    busy = true;
    try {
      return await start(projectRoot, sdk, config);
    } finally {
      busy = false;
    }
  }

  const provider = {
    // Um F5 sem launch.json chega com a configuração vazia.
    resolveDebugConfiguration(_folder, config) {
      return { ...config, type: "rv32", request: config.request || "launch", name: config.name || "RV32: Debug" };
    },
    async resolveDebugConfigurationWithSubstitutedVariables(folder, config) {
      try {
        return await resolve(folder, config);
      } catch (error) {
        await vscode.window.showErrorMessage(`RV32: ${error.message}`);
        return undefined;
      }
    }
  };

  context.subscriptions.push(
    vscode.debug.registerDebugConfigurationProvider("rv32", provider),
    vscode.debug.onDidTerminateDebugSession((session) => {
      if (session.configuration.program?.endsWith(path.join(".rv32", "debug", "program.elf"))) stop(current);
    }),
    { dispose: () => stop(current) },
    vscode.commands.registerCommand("rv32.debug", async (uri) => {
      const folder = firstWorkspaceFolder(uri);
      if (!folder) {
        await vscode.window.showErrorMessage("Open an RV32 project folder first.");
        return;
      }
      const resource = uri || vscode.window.activeTextEditor?.document.uri;
      await vscode.debug.startDebugging(folder, {
        type: "rv32",
        request: "launch",
        name: "RV32: Debug",
        project: core.projectDirectory(resource?.fsPath, folder.uri.fsPath)
      });
    })
  );
}

module.exports = {
  cppdbgConfiguration,
  findExecutable,
  register,
  serverCommand,
  startServer,
  stop
};

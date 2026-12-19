"use strict";

const assert = require("node:assert/strict");
const childProcess = require("node:child_process");
const crypto = require("node:crypto");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const test = require("node:test");

const builder = require("../src/build");
const debug = require("../src/debug");

const session = {
  elf: "/work/app/.rv32/debug/program.elf",
  entry: "app::main",
  gdb: "/work/app/.rv32/debug/rust-gdb",
  gdbinit: "/work/app/.rv32/debug/gdbinit",
  platform: "/work/hardware/platform.yaml",
  out: "/work/app/.rv32/debug",
  rust: true,
  scripts: ["/work/libs.gdb"]
};

function temporaryDirectory() {
  return fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "rv32-debug-")));
}

test("cppdbg launches through the GDB script of riscv-tools", () => {
  const config = debug.cppdbgConfiguration({ name: "RV32: Debug" }, session, "/work/app");

  assert.equal(config.type, "cppdbg");
  assert.equal(config.program, session.elf);
  assert.equal(config.miDebuggerPath, session.gdb);
  assert.equal(config.launchCompleteCommand, "exec-continue");
  assert.deepEqual(config.customLaunchSetupCommands.map((command) => command.text), [
    "-enable-pretty-printing",
    `-file-exec-and-symbols "${session.elf}"`,
    `-interpreter-exec console "source ${session.gdbinit}"`,
    "-break-insert -t app::main"
  ]);
});

test("stopAtEntry false leaves only the user breakpoints", () => {
  const config = debug.cppdbgConfiguration({ name: "x", stopAtEntry: false }, session, "/work/app");

  assert.equal(config.customLaunchSetupCommands.length, 3);
});

test("the server is riscv-tools debug with the program folder and valid ports", () => {
  const command = debug.serverCommand("/work/app", session, { gdbPort: 4000 });

  assert.deepEqual(command, [
    "riscv-tools", "--root", "/work/app", "debug", session.elf,
    "--platform", session.platform, "--semihosting-dir", "/work/app", "--out", session.out,
    "--gdb-port", "4000", "--jtag-port", "9824",
    "--gdb-script", "/work/libs.gdb", "--rust", "--serve"
  ]);
  assert.throws(() => debug.serverCommand("/work/app", session, { jtagPort: 70000 }), /Invalid TCP port/);
});

test("executables are found on PATH", () => {
  const folder = temporaryDirectory();
  fs.writeFileSync(path.join(folder, "gdb-stub"), "");

  assert.equal(debug.findExecutable("gdb-stub", folder), path.join(folder, "gdb-stub"));
  assert.equal(debug.findExecutable("/opt/gdb", folder), "/opt/gdb");
  assert.throws(() => debug.findExecutable("missing", folder), /Dev Container/);
});

test("the server is ready on the OpenOCD line and ends on SIGINT", async () => {
  const output = [];
  const { child, ready } = debug.startServer({
    command: ["bash", "-c", "printf 'building\\nOpenOCD waits on 127.0.0.1:3333; GDB script: g\\n'; exec sleep 60"],
    env: process.env,
    onOutput: (text) => output.push(text)
  });
  await ready;
  const ended = new Promise((resolve) => child.once("exit", (_code, signal) => resolve(signal)));
  debug.stop(child);

  assert.equal(await ended, "SIGINT");
  assert.match(output.join(""), /building/);
});

test("a server that ends before the GDB can connect is an error", async () => {
  const { ready } = debug.startServer({
    command: ["bash", "-c", "exit 3"],
    env: process.env,
    onOutput: () => {}
  });

  await assert.rejects(ready, /status 3/);
});

test("the program options come from the [project] table only", () => {
  const options = builder.projectOptions([
    "[other]", 'language = "rust"', "[project]", "# sources = [\"no.c\"]",
    'language = "cpp"', 'name = "flight"', 'sources = [', '  "src/a.cpp",', '  "src/b.c",', "]",
    "exceptions = true"
  ].join("\n"));

  assert.deepEqual(options, {
    language: "cpp", name: "flight", manifest: "Cargo.toml",
    sources: ["src/a.cpp", "src/b.c"], exceptions: true
  });
  assert.throws(() => builder.projectOptions("[project]\nlanguage = \"asm\""), /project.language/);
});

test("the Rust entry is the main of the library crate", () => {
  assert.equal(builder.rustEntry('[package]\nname = "my-app"\n[lib]\ncrate-type = ["staticlib"]'), "my_app::main");
  assert.equal(builder.rustEntry('[package]\nname = "x"\n[lib]\nname = "app"'), "app::main");
});

test("the memory map comes from the platform specs the SDK includes", () => {
  const root = temporaryDirectory();
  const project = path.join(root, "apps", "app");
  const key = crypto.createHash("sha256").update(project).digest("hex").slice(0, 10);
  const work = path.join(root, "build", "sdk", `app-${key}`);
  const specs = path.join(root, "rv.specs");
  fs.mkdirSync(project, { recursive: true });
  fs.mkdirSync(work, { recursive: true });
  fs.writeFileSync(path.join(work, "sections.specs"), `%include <${specs}>\n`);
  fs.writeFileSync(specs, "--defsym=__flash=0x1000 --defsym=__flash_size=0x10000 " +
    "--defsym=__ram=0x100000 --defsym=__ram_size=0xFBE0");

  assert.deepEqual(builder.memoryFlags(builder.platformSpecs(root, project, "app")), [
    "-Wl,--defsym=__flash=0x1000",
    "-Wl,--defsym=__flash_size=0x10000",
    "-Wl,--defsym=__ram=0x100000",
    "-Wl,--defsym=__ram_size=0xFBE0"
  ]);
  assert.throws(() => builder.memoryFlags(""), /__flash/);
});

test("the debug build leaves the platform runtime out and keeps the drivers", () => {
  const records = [
    { file: "/w/app/src/main.cpp", arguments: ["g++", "-I/inc", "-isystem/libs", "-Os"] },
    { file: "/w/hw/Platform/runtime/jtag/stdio.c", arguments: ["gcc", "-I/inc"] },
    { file: "/w/hw/build/sdk/app/cxx/syscalls.c", arguments: ["gcc"] },
    { file: "/w/app/vendor/UART/uart.c", arguments: ["gcc", "-I/inc"] }
  ];
  const sources = builder.programSources(records, "/w/app", "/w/hw", ["src/extra.c"]);

  assert.deepEqual(sources, ["/w/app/src/main.cpp", "/w/app/vendor/UART/uart.c", "/w/app/src/extra.c"]);
  assert.deepEqual(builder.includeFlags(records), ["-I/inc", "-isystem/libs"]);
});

test("C++ is compiled and linked with g++, without optimization", () => {
  const commands = builder.compileCommands({
    options: { language: "cpp", exceptions: false },
    march: "rv32im",
    sources: ["/w/app/src/main.cpp", "/w/app/vendor/u.c"],
    includes: ["-I/inc"],
    libraries: { link_flags: ["-L/libs"] },
    memory: ["-Wl,--defsym=__ram=0x1"],
    out: "/out"
  });

  assert.equal(commands.length, 3);
  assert.equal(commands[0][0], "riscv32-unknown-elf-g++");
  assert.ok(commands[0].includes("-std=gnu++23") && commands[0].includes("-O0"));
  assert.equal(commands[1][0], "riscv32-unknown-elf-gcc");
  assert.ok(commands[1].includes("-std=gnu23"));
  const link = commands[2];
  assert.equal(link[0], "riscv32-unknown-elf-g++");
  for (const flag of ["--oslib=semihost", "--crt0=semihost", "-L/libs", "-mabi=ilp32", "/out/program.elf"]) {
    assert.ok(link.includes(flag), flag);
  }
});

test("Rust knows it runs on Spike and which drivers exist", () => {
  const flags = builder.rustCfgs(["uart"], "#[cfg(all(rv32_has_timer, not(rv32_spike)))]");

  assert.ok(flags.includes("--cfg=rv32_spike"));
  assert.ok(flags.includes("--cfg=rv32_has_uart"));
  assert.ok(flags.includes("--check-cfg=cfg(rv32_has_timer)"));
  assert.ok(!flags.includes("--cfg=rv32_has_timer"));
});

test("the manifest offers debugging for C, C++ and Rust", () => {
  const manifest = require("../package.json");
  const [debuggerEntry] = manifest.contributes.debuggers;

  assert.equal(debuggerEntry.type, "rv32");
  assert.deepEqual(debuggerEntry.languages, ["c", "cpp", "rust"]);
  assert.deepEqual(manifest.contributes.breakpoints.map((entry) => entry.language), ["c", "cpp", "rust"]);
  for (const entry of manifest.contributes.menus["editor/title"]) {
    assert.match(entry.when, /resourceLangId == cpp/);
  }
});

test("F5 starts the server, shows its console and ends it with the session", async (t) => {
  const root = temporaryDirectory();
  fs.writeFileSync(path.join(root, "rv32.toml"), "[project]\n");
  const tools = path.join(root, "bin");
  fs.mkdirSync(tools);
  fs.writeFileSync(path.join(tools, "riscv-tools"),
    "#!/bin/sh\necho 'OpenOCD waits on 127.0.0.1:3333; GDB script: g'\nexec sleep 60\n", { mode: 0o755 });
  const searchPath = process.env.PATH;
  const spawn = childProcess.spawn;
  const children = [];
  process.env.PATH = `${tools}${path.delimiter}${searchPath}`;
  childProcess.spawn = (...args) => {
    const child = spawn(...args);
    children.push(child);
    return child;
  };
  t.after(() => {
    childProcess.spawn = spawn;
    process.env.PATH = searchPath;
  });
  let provider;
  let onTerminate;
  let terminalText = "";
  const errors = [];
  let activated = 0;
  const vscode = {
    EventEmitter: class {
      listeners = [];
      event = (listener) => this.listeners.push(listener);
      fire(value) { for (const listener of this.listeners) listener(value); }
    },
    window: {
      createTerminal: ({ pty }) => {
        pty.onDidWrite((text) => { terminalText += text; });
        pty.open();
        return { show() {}, dispose() {} };
      },
      showErrorMessage: async (message) => errors.push(message)
    },
    workspace: { saveAll: async () => true },
    extensions: { getExtension: () => ({ activate: async () => { activated += 1; } }) },
    commands: { registerCommand: () => ({ dispose() {} }) },
    debug: {
      registerDebugConfigurationProvider: (_type, value) => { provider = value; },
      onDidTerminateDebugSession: (listener) => { onTerminate = listener; }
    }
  };
  debug.register(vscode, { subscriptions: [] }, {
    requireSdkPath: async () => "/sdk",
    firstWorkspaceFolder: () => ({ uri: { fsPath: root } }),
    build: async ({ run }) => {
      await run(["bash", "-c", "echo compiled"]);
      return { ...session, gdb: "bash", entry: "main", rust: false, scripts: [] };
    }
  });

  const empty = provider.resolveDebugConfiguration(undefined, {});
  const folder = { uri: { fsPath: root } };
  const config = await provider.resolveDebugConfigurationWithSubstitutedVariables(folder, { ...empty, project: root });
  const second = await provider.resolveDebugConfigurationWithSubstitutedVariables(folder, { ...empty, project: root });
  const server = children.at(-1);
  // A recusa da segunda não derruba o servidor da primeira.
  await new Promise((resolve) => setTimeout(resolve, 200));
  assert.equal(server.signalCode, null);
  const ended = new Promise((resolve) => server.once("exit", (_code, signal) => resolve(signal)));
  onTerminate({ configuration: config });

  assert.equal(activated, 1);
  assert.equal(config.program, session.elf);
  assert.match(config.customLaunchSetupCommands.at(-1).text, /-break-insert -t main/);
  assert.match(config.miDebuggerPath, /bash$/);
  assert.match(terminalText, /compiled[\s\S]*OpenOCD waits/);
  assert.equal(second, undefined);
  assert.match(errors.join(), /already running/);
  assert.equal(await ended, "SIGINT");
});

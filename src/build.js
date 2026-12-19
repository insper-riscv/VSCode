"use strict";

// Construção de depuração de um programa do SDK: um ELF sem otimização, ligado
// à picolibc com semihosting no mapa de memória da plataforma. O console e os
// arquivos do programa são os do computador, e os periféricos ficam de fora,
// porque o Spike não os tem.

const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");

const CXX_SOURCE = /\.(cpp|cc)$/;
const SYMBOLS = ["__flash", "__flash_size", "__ram", "__ram_size"];
// Sem otimização, para o depurador ver cada linha e cada variável.
const DEBUG_FLAGS = ["-g", "-O0", "-Wall", "-Wextra", "-Werror"];
const SEMIHOST_FLAGS = [
  "--specs=picolibc.specs",
  "--oslib=semihost",
  "--crt0=semihost",
  // O código sem uso sai do ELF, que sem otimização não caberia na memória.
  "-Wl,--gc-sections"
];
// Variáveis que tornam depurável o perfil `release` do Cargo.
const CARGO_PROFILE = {
  CARGO_PROFILE_RELEASE_OPT_LEVEL: "0",
  CARGO_PROFILE_RELEASE_DEBUG: "2",
  CARGO_PROFILE_RELEASE_LTO: "false"
};
const PRINTERS = "lib/rustlib/etc/gdb_load_rust_pretty_printers.py";

// O texto de uma tabela de um TOML simples, como o `rv32.toml`.
function tomlTable(text, table) {
  const lines = text.split("\n");
  const start = lines.findIndex((line) => line.trim() === `[${table}]`);
  if (start < 0) return "";
  const rest = lines.slice(start + 1);
  const end = rest.findIndex((line) => /^\s*\[/.test(line));
  return (end < 0 ? rest : rest.slice(0, end)).filter((line) => !/^\s*#/.test(line)).join("\n");
}

function tomlString(table, key) {
  return table.match(new RegExp(`^\\s*${key}\\s*=\\s*"([^"]*)"`, "m"))?.[1];
}

function projectOptions(text) {
  const table = tomlTable(text, "project");
  const list = table.match(/^\s*sources\s*=\s*\[([^\]]*)\]/m)?.[1] || "";
  const language = tomlString(table, "language");
  if (!["c", "cpp", "rust"].includes(language)) throw new Error("project.language must be c, cpp or rust");
  return {
    language,
    name: tomlString(table, "name") || "app",
    manifest: tomlString(table, "manifest") || "Cargo.toml",
    sources: [...list.matchAll(/"([^"]*)"/g)].map((match) => match[1]),
    exceptions: /^\s*exceptions\s*=\s*true\b/m.test(table)
  };
}

// O `main` de um crate, onde a depuração de Rust para ao começar.
function rustEntry(manifest) {
  const name = tomlString(tomlTable(manifest, "lib"), "name") || tomlString(tomlTable(manifest, "package"), "name");
  if (!name) throw new Error("Cargo.toml has no package name");
  return `${name.replace(/-/g, "_")}::main`;
}

// Um campo "rótulo: valor" da saída do `rv32-project setup`.
function setupField(output, label) {
  const line = output.split("\n").find((entry) => entry.startsWith(`${label}: `));
  if (!line) throw new Error(`The SDK did not report "${label}". Update hardware/Platform.`);
  return line.slice(label.length + 2).replace(/ \([^()]*\)\s*$/, "").trim();
}

function abiOf(march) {
  return march.startsWith("rv32e") ? "ilp32e" : "ilp32";
}

// O mapa de memória, lido dos `--defsym` do specs da plataforma.
function memoryFlags(specs) {
  return SYMBOLS.map((symbol) => {
    const value = specs.match(new RegExp(`--defsym=${symbol}=(0x[0-9A-Fa-f]+|\\d+)`))?.[1];
    if (!value) throw new Error(`The platform specs file does not define ${symbol}`);
    return `-Wl,--defsym=${symbol}=${value}`;
  });
}

// O specs da plataforma, que o SDK inclui no specs do programa.
function platformSpecs(hardware, projectRoot, name) {
  const key = crypto.createHash("sha256").update(fs.realpathSync(projectRoot)).digest("hex").slice(0, 10);
  const wrapper = path.join(hardware, "build", "sdk", `${name}-${key}`, "sections.specs");
  const included = fs.readFileSync(wrapper, "utf8").match(/^%include <(.+)>$/m)?.[1];
  if (!included) throw new Error(`${wrapper} includes no platform specs`);
  return fs.readFileSync(included, "utf8");
}

function hardwareOf(platform) {
  for (let folder = path.dirname(platform); folder !== path.dirname(folder); folder = path.dirname(folder)) {
    if (fs.existsSync(path.join(folder, "Platform", "paths.yaml"))) return folder;
  }
  throw new Error(`${platform} is not inside a project with Platform`);
}

function inside(folder, file) {
  const relative = path.relative(folder, file);
  return !relative.startsWith("..") && !path.isAbsolute(relative);
}

// Os fontes do programa e dos drivers dele. O runtime da plataforma, em
// `hardware/`, fica de fora: o console é o da picolibc com semihosting.
function programSources(records, projectRoot, hardware, extra) {
  const found = records
    .map((record) => record.file)
    .filter((file) => inside(projectRoot, file) && !inside(path.join(hardware, "build"), file));
  return [...new Set([...found, ...extra.map((item) => path.resolve(projectRoot, item))])];
}

// Os `-I` e `-isystem` que o SDK calculou.
function includeFlags(records) {
  const flags = records.flatMap((record) => record.arguments).filter((arg) => /^-(I|isystem)/.test(arg));
  return [...new Set(flags)];
}

// Um comando por fonte e, por último, o da ligação.
function compileCommands({ options, march, sources, includes, libraries, memory, out, extraObjects = [] }) {
  const target = [`-march=${march}`, `-mabi=${abiOf(march)}`];
  const driver = options.language === "cpp" ? "riscv32-unknown-elf-g++" : "riscv32-unknown-elf-gcc";
  const exceptions = options.exceptions ? [] : ["-fno-exceptions", "-fno-rtti"];
  const objects = [];
  const commands = sources.map((source, index) => {
    const cxx = CXX_SOURCE.test(source);
    const object = path.join(out, `${index}-${path.parse(source).name}.o`);
    objects.push(object);
    return [
      cxx ? "riscv32-unknown-elf-g++" : "riscv32-unknown-elf-gcc",
      ...target,
      ...(cxx ? ["-std=gnu++23", ...exceptions] : ["-std=gnu23"]),
      ...DEBUG_FLAGS,
      "-DRV32_SPIKE",
      "--specs=picolibc.specs",
      ...(libraries.compile_flags || []),
      ...includes,
      "-c", source,
      "-o", object
    ];
  });
  commands.push([
    driver,
    ...target,
    ...SEMIHOST_FLAGS,
    ...(libraries.link_flags || []),
    ...memory,
    ...objects,
    ...extraObjects,
    "-o", path.join(out, "program.elf")
  ]);
  return commands;
}

// Os `cfg` que dizem ao Rust que roda no Spike e quais drivers existem. Um
// `cfg` que o código cita é esperado, haja ou não o periférico.
function rustCfgs(present, code) {
  const named = [...code.matchAll(/\brv32_has_(\w+)/g)].map((match) => match[1]);
  return [
    "--check-cfg=cfg(rv32_spike)",
    "--cfg=rv32_spike",
    ...[...new Set([...present, ...named])].sort().map((name) => `--check-cfg=cfg(rv32_has_${name})`),
    ...present.map((name) => `--cfg=rv32_has_${name}`)
  ];
}

function filesUnder(folder, suffix) {
  if (!fs.existsSync(folder)) return [];
  return fs.readdirSync(folder, { recursive: true })
    .filter((name) => name.endsWith(suffix))
    .map((name) => path.join(folder, name));
}

function cargoBuild({ projectRoot, options, march, built, out, environment }) {
  const family = march.startsWith("rv32e") ? "riscv32e" : "riscv32i";
  const target = built.target || `${family}-unknown-none-elf`;
  const targetDir = path.join(out, "cargo");
  const vendor = path.join(projectRoot, "vendor");
  const present = fs.existsSync(vendor)
    ? fs.readdirSync(vendor).filter((name) => fs.existsSync(path.join(vendor, name, "rust")))
      .map((name) => name.toLowerCase()).sort()
    : [];
  const code = filesUnder(path.join(projectRoot, "src"), ".rs")
    .map((file) => fs.readFileSync(file, "utf8")).join("\n");
  return {
    command: [
      "cargo", "build", "--release",
      "--manifest-path", path.resolve(projectRoot, options.manifest),
      "--target", target,
      "--target-dir", targetDir,
      ...(built.cargo_flags || [])
    ],
    env: {
      ...environment,
      ...built.env,
      ...CARGO_PROFILE,
      // Na forma codificada, um caminho com espaços continua um só argumento.
      CARGO_ENCODED_RUSTFLAGS: [...(built.rustflags || []), ...rustCfgs(present, code)].join("\x1f")
    },
    release: path.join(targetDir, target, "release")
  };
}

// O campo `data` do `build-libs`, vazio numa imagem sem bibliotecas sob demanda.
async function libraryData(run, hardware, platform, extra = []) {
  const command = ["riscv-tools", "--root", hardware, "build-libs", "--platform", platform, "--json", ...extra];
  const { stdout } = await run(command, { capture: true, check: false });
  try {
    const document = JSON.parse(stdout);
    return document.ok ? document.data : {};
  } catch {
    return {};
  }
}

// Um `rust-gdb` que chama o GDB do RISC-V.
function rustGdbWrapper(out) {
  const wrapper = path.join(out, "rust-gdb");
  fs.writeFileSync(wrapper, "#!/bin/sh\nRUST_GDB=riscv32-unknown-elf-gdb\nexport RUST_GDB\nexec rust-gdb \"$@\"\n");
  fs.chmodSync(wrapper, 0o755);
  return wrapper;
}

// Prepara o programa pelo SDK, compila o ELF e descreve a sessão. `run` roda um
// comando e devolve `{ status, stdout }`.
async function build({ run, sdk, projectRoot, environment = process.env }) {
  const setup = await run([path.join(sdk, "scripts", "rv32-project"), "--project", projectRoot, "setup"],
    { capture: true });
  const platform = setupField(setup.stdout, "Plataforma");
  const march = setupField(setup.stdout, "march");
  const options = projectOptions(fs.readFileSync(path.join(projectRoot, "rv32.toml"), "utf8"));
  const records = JSON.parse(fs.readFileSync(path.join(projectRoot, ".rv32", "compile_commands.json"), "utf8"));
  const hardware = hardwareOf(platform);
  const out = path.join(projectRoot, ".rv32", "debug");
  fs.mkdirSync(out, { recursive: true });

  const rust = options.language === "rust";
  const libraries = await libraryData(run, hardware, platform);
  const extraObjects = [];
  if (rust) {
    const built = await libraryData(run, hardware, platform, ["--rust"]);
    const cargo = cargoBuild({ projectRoot, options, march, built, out, environment });
    await run(cargo.command, { env: cargo.env });
    const library = filesUnder(cargo.release, ".a").find((file) => path.dirname(file) === cargo.release);
    if (!library) throw new Error('Cargo.toml needs [lib] with crate-type = ["staticlib"]');
    extraObjects.push(library);
  }
  const commands = compileCommands({
    options,
    march,
    sources: programSources(records, projectRoot, hardware, options.sources),
    includes: includeFlags(records),
    libraries,
    memory: memoryFlags(platformSpecs(hardware, projectRoot, options.name)),
    out,
    extraObjects
  });
  for (const command of commands) await run(command, { cwd: projectRoot });

  const scripts = [path.join(hardware, "build", "libs", "gdbinit")].filter((file) => fs.existsSync(file));
  let gdb = "riscv32-unknown-elf-gdb";
  let entry = "main";
  if (rust) {
    // Uma biblioteca estática não carrega sozinha os formatadores do rust-gdb.
    const { stdout } = await run(["rustc", "--print", "sysroot"], { capture: true });
    scripts.push(path.join(stdout.trim(), PRINTERS));
    gdb = rustGdbWrapper(out);
    entry = rustEntry(fs.readFileSync(path.resolve(projectRoot, options.manifest), "utf8"));
  }
  return {
    elf: path.join(out, "program.elf"),
    entry,
    gdb,
    gdbinit: path.join(out, "gdbinit"),
    platform,
    out,
    rust,
    scripts
  };
}

module.exports = {
  build,
  compileCommands,
  hardwareOf,
  includeFlags,
  memoryFlags,
  platformSpecs,
  programSources,
  projectOptions,
  rustCfgs,
  rustEntry,
  setupField
};

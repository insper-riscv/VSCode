// Teste de depuração dentro do VS Code, com a extensão C/C++ da Microsoft. O
// workspace é a pasta de um programa. RV32_DEBUG_SDK é a pasta do SDK,
// RV32_DEBUG_BREAKS as linhas dos pontos de parada ("src/main.c:4,14"),
// RV32_DEBUG_RESULT o JSON com o que o depurador mostrou e RV32_DEBUG_EXPECT,
// opcional, o que cada parada tem de mostrar: um trecho do nome da função e um
// trecho do valor de cada variável (`integration/run-debug.sh`).
const vscode = require("vscode");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const TIMEOUT_MS = 240000;

// Fila das paradas que o adaptador do depurador informa.
function stopQueue() {
  const stops = [];
  const waiting = [];
  return {
    push(stop) {
      if (waiting.length) waiting.shift()(stop);
      else stops.push(stop);
    },
    next(what) {
      if (stops.length) return Promise.resolve(stops.shift());
      return new Promise((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error(`no stop: ${what}`)), TIMEOUT_MS);
        waiting.push((stop) => {
          clearTimeout(timer);
          resolve(stop);
        });
      });
    }
  };
}

async function inspect(session, threadId) {
  const { stackFrames } = await session.customRequest("stackTrace", { threadId, startFrame: 0, levels: 10 });
  const [top] = stackFrames;
  const { scopes } = await session.customRequest("scopes", { frameId: top.id });
  const locals = await session.customRequest("variables", { variablesReference: scopes[0].variablesReference });
  return {
    frames: stackFrames.map((frame) => frame.name),
    line: top.line,
    source: top.source && path.basename(top.source.path || top.source.name),
    variables: Object.fromEntries(locals.variables.map((entry) => [entry.name, entry.value]))
  };
}

// Confere cada parada com o esperado, na ordem.
function verify(stops, expected) {
  assert.equal(stops.length, expected.length);
  expected.forEach((want, index) => {
    const stop = stops[index];
    assert.ok(stop.frames[0].includes(want.frame), `stop ${index} in ${stop.frames[0]}, not ${want.frame}`);
    for (const [name, value] of Object.entries(want.variables)) {
      const found = stop.variables[name];
      assert.ok(found?.includes(value), `stop ${index}: ${name} is ${found}, not ${value}`);
    }
  });
}

exports.run = async function () {
  const folder = vscode.workspace.workspaceFolders[0];
  const [file, lines] = process.env.RV32_DEBUG_BREAKS.split(":");
  const result = { stops: [], output: "" };
  try {
    await vscode.workspace.getConfiguration("rv32")
      .update("sdkPath", process.env.RV32_DEBUG_SDK, vscode.ConfigurationTarget.Global);
    const extension = vscode.extensions.getExtension("insper-riscv.rv32-development");
    assert.ok(extension);
    await extension.activate();

    const source = vscode.Uri.file(path.join(folder.uri.fsPath, file));
    await vscode.window.showTextDocument(await vscode.workspace.openTextDocument(source));
    vscode.debug.addBreakpoints(lines.split(",").map((line) =>
      new vscode.SourceBreakpoint(new vscode.Location(source, new vscode.Position(Number(line) - 1, 0)))));

    const stops = stopQueue();
    let terminated = false;
    vscode.debug.registerDebugAdapterTrackerFactory("cppdbg", {
      createDebugAdapterTracker: () => ({
        onDidSendMessage(message) {
          if (message.type !== "event") return;
          if (message.event === "stopped") stops.push(message.body);
          if (message.event === "output") result.output += message.body.output;
        }
      })
    });
    vscode.debug.onDidTerminateDebugSession(() => { terminated = true; });

    assert.ok(await vscode.debug.startDebugging(folder, { type: "rv32", request: "launch", name: "test" }));
    const expected = ["entry", ...lines.split(",")];
    for (const what of expected) {
      const stop = await stops.next(what);
      const session = vscode.debug.activeDebugSession;
      const state = { reason: stop.reason, ...await inspect(session, stop.threadId) };
      result.stops.push(state);
      if (what === expected[1]) {
        // Passo por cima, antes de continuar.
        await session.customRequest("next", { threadId: stop.threadId });
        const stepped = await stops.next("step");
        result.stops.push({ reason: stepped.reason, ...await inspect(session, stepped.threadId) });
      }
      await session.customRequest("continue", { threadId: stop.threadId });
    }
    // O programa termina parado na saída; encerrar a sessão derruba o servidor.
    await stops.next("exit");
    await vscode.debug.stopDebugging();
    for (let i = 0; i < 100 && !terminated; i++) await new Promise((resolve) => setTimeout(resolve, 100));
    await new Promise((resolve) => setTimeout(resolve, 8000));
    assert.ok(terminated);
    if (process.env.RV32_DEBUG_EXPECT) {
      verify(result.stops, JSON.parse(fs.readFileSync(process.env.RV32_DEBUG_EXPECT, "utf8")));
    }
    result.passed = true;
  } catch (error) {
    result.passed = false;
    result.error = String(error.stack || error);
    throw error;
  } finally {
    fs.writeFileSync(process.env.RV32_DEBUG_RESULT, JSON.stringify(result, null, 2));
  }
};

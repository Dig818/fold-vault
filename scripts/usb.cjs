// Serve the working tree to the separate Android development client over USB.
const { spawn, spawnSync } = require("node:child_process");
const { existsSync } = require("node:fs");
const { createServer } = require("node:net");
const { join } = require("node:path");
const { setTimeout: delay } = require("node:timers/promises");

const { env } = require("../eas.json").build.usb;
Object.assign(process.env, env);
const { android, scheme } = require("../app.config.js")({
  config: require("../app.json").expo,
});
const port = 8098;
const address = `http://127.0.0.1:${port}`;
const socket = `tcp:${port}`;
const binary = process.platform === "win32" ? "adb.exe" : "adb";
const adb =
  [
    process.env.ANDROID_HOME,
    process.env.ANDROID_SDK_ROOT,
    process.env.LOCALAPPDATA &&
      join(process.env.LOCALAPPDATA, "Android", "Sdk"),
  ]
    .filter(Boolean)
    .map((root) => join(root, "platform-tools", binary))
    .find(existsSync) || binary;

function device(...args) {
  const result = spawnSync(adb, ["-d", ...args], {
    encoding: "utf8",
    windowsHide: true,
    timeout: 10000,
  });
  if (result.error?.code === "ENOENT")
    throw new Error("Install Android SDK Platform-Tools and set ANDROID_HOME.");
  if (result.status !== 0)
    throw new Error(
      "Connect one Android phone by USB, unlock it and allow USB debugging on this PC.",
    );
  return result.stdout.trim();
}

let metro;
let mapped = false;
function stop(code) {
  if (metro?.exitCode === null) metro.kill();
  if (mapped) {
    try {
      device("reverse", "--remove", socket);
    } catch {
      // Disconnecting USB also drops the reverse mapping.
    }
  }
  process.exit(code);
}
process.once("SIGINT", () => stop(0));
process.once("SIGTERM", () => stop(0));

async function start() {
  device("get-state");
  await new Promise((resolve, reject) => {
    const check = createServer();
    check.once("error", () =>
      reject(
        new Error(`Port ${port} is busy. Stop the other Metro session first.`),
      ),
    );
    check.listen(port, "127.0.0.1", () => check.close(resolve));
  });
  const childEnv = {
    ...process.env,
    EXPO_OFFLINE: "1",
    EXPO_NO_TELEMETRY: "1",
  };
  delete childEnv.CI;
  metro = spawn(
    process.execPath,
    [
      require.resolve("expo/bin/cli"),
      "start",
      "--dev-client",
      "--localhost",
      "--scheme",
      scheme,
      "--port",
      String(port),
    ],
    { stdio: "inherit", env: childEnv },
  );
  metro.once("exit", (code) => stop(code ?? 1));
  const deadline = Date.now() + 90000;
  while (true) {
    if (Date.now() > deadline)
      throw new Error("Metro did not start in 90 seconds.");
    await delay(500);
    const response = await fetch(address + "/status", {
      signal: AbortSignal.timeout(2500),
    }).catch(() => null);
    if (
      response?.ok &&
      (await response.text()).includes("packager-status:running")
    )
      break;
  }
  const installed = () =>
    device("shell", "pm", "list", "packages", android.package)
      .split(/\r?\n/)
      .includes(`package:${android.package}`);
  if (!installed()) {
    console.log(
      "Waiting for the one-time Fold Dev installation. Keep USB connected.",
    );
    while (!installed()) await delay(3000);
  }
  const routes = device("reverse", "--list").split(/\r?\n/);
  const existing = routes
    .map((line) => line.split(/\s+/))
    .find((fields) => fields.at(-2) === socket);
  if (existing && existing.at(-1) !== socket)
    throw new Error(`Phone port ${port} is already forwarded elsewhere.`);
  if (!existing) {
    device("reverse", "--no-rebind", socket, socket);
    mapped = true;
  }
  const url = `${scheme}://?__expo_url=${encodeURIComponent(address)}`;
  const launch = device(
    "shell",
    "am",
    "start",
    "-W",
    "-a",
    "android.intent.action.VIEW",
    "-d",
    url,
    "-p",
    android.package,
  );
  if (!launch.includes("Status: ok"))
    throw new Error("Could not open Fold Dev. Check the USB build.");
  console.log(
    "Fold Dev opened over USB. Save edits for Fast Refresh. Press Ctrl+C to stop.",
  );
}

start().catch((error) => {
  console.error(error.message);
  stop(1);
});

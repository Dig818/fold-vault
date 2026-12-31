// Reuse an installed AVD without persisting any changes to its data.
const { existsSync } = require("node:fs");
const { join } = require("node:path");
const { spawnSync } = require("node:child_process");

const executable = process.platform === "win32" ? "emulator.exe" : "emulator";
const binary =
  [
    process.env.ANDROID_HOME,
    process.env.ANDROID_SDK_ROOT,
    process.env.LOCALAPPDATA &&
      join(process.env.LOCALAPPDATA, "Android", "Sdk"),
  ]
    .filter(Boolean)
    .map((root) => join(root, "emulator", executable))
    .find(existsSync) || executable;
const result = spawnSync(binary, ["-list-avds"], { encoding: "utf8" });
if (result.status !== 0) {
  console.error("Set ANDROID_HOME to an SDK with Android Emulator installed.");
  process.exit(1);
}
const devices = result.stdout.trim().split(/\r?\n/).filter(Boolean);
const name = process.argv[2] || (devices.length === 1 && devices[0]);
if (!name || !devices.includes(name)) {
  console.log("Usage: npm run emulator -- <AVD name>");
  console.log(devices.join("\n") || "Create an AVD in Android Studio first.");
  process.exit(process.argv[2] === "--list" ? 0 : 1);
}
console.log("Temporary emulator. Drag the test APK onto the booted phone.");
const run = spawnSync(
  binary,
  [
    "-avd",
    name,
    "-read-only",
    "-no-snapshot",
    "-memory",
    "3072",
    "-no-boot-anim",
    "-gpu",
    "swiftshader",
  ],
  { stdio: "inherit" },
);
process.exitCode = run.status ?? 1;

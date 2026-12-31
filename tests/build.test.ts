import assert from "node:assert/strict";
import test from "node:test";
import { execFileSync } from "node:child_process";
import { build } from "../eas.json";

test("only Fold Dev can reach Metro and it has separate Android storage", () => {
  for (const [profile, { env }] of Object.entries(build)) {
    const dev = profile === "usb";
    const config = JSON.parse(
      execFileSync(
        process.execPath,
        [
          require.resolve("expo/bin/cli"),
          "config",
          "--type",
          "public",
          "--json",
        ],
        {
          encoding: "utf8",
          env: {
            ...process.env,
            EXPO_NO_TELEMETRY: "1",
            FOLD_USB_DEV: "0",
            ...env,
          },
        },
      ),
    );
    assert.equal(
      config.android.package,
      dev ? "dev.foldvault.usb" : "dev.foldvault.preview",
    );
    assert.equal(config.android.allowBackup, false);
    assert.equal(
      config.android.blockedPermissions.includes("android.permission.INTERNET"),
      !dev,
    );
    assert.ok(
      config.plugins.some(
        ([name, options]: [string, { useSQLCipher?: boolean }]) =>
          name === "expo-sqlite" && options.useSQLCipher === true,
      ),
    );
  }
});

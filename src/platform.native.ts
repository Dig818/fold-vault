import { Platform } from "react-native";
import {
  isRunningInExpoGo,
  requireNativeModule,
  requireOptionalNativeModule,
} from "expo";
import type { CopyResult } from "./copy";
import type { DeriveV1 } from "./domain/crypto";
import { getRandomValues } from "expo-crypto";
import * as Auth from "expo-local-authentication";
import * as Store from "expo-secure-store";
import * as Screen from "expo-screen-capture";
import { bytesToHex, hexToBytes } from "@noble/hashes/utils.js";
import { equalBytes } from "@noble/ciphers/utils.js";
import { VaultService } from "./domain/vault";
import { openDatabaseAsync, deleteDatabaseAsync } from "expo-sqlite";
import { sqlite } from "./storage/sqlite";

export const testing = isRunningInExpoGo();
const clipboard = testing
  ? null
  : requireOptionalNativeModule<{
      write(value: string): Promise<boolean>;
    }>("FoldClipboard");
export async function writeClipboard(value: string): Promise<CopyResult> {
  if (!clipboard?.write) return "unsupported";
  return (await clipboard.write(value)) === true ? "copied" : "failed";
}
const androidKdf =
  !testing && Platform.OS === "android"
    ? requireNativeModule<{ deriveV1: DeriveV1 }>("FoldKdf")
    : null;
const scope = testing ? "fold.go.v1" : "fold.v1";
const keyName = (id: string) => scope + "." + id;
const options: Store.SecureStoreOptions = {
  keychainService: scope + ".biometric",
  requireAuthentication: true,
  authenticationPrompt: "Unlock your Void profile",
  keychainAccessible: Store.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
};
export async function biometricIssue(): Promise<string> {
  try {
    if (testing && Platform.OS === "ios")
      return "Use your password in Expo Go on iOS. Test biometrics in a standalone build.";
    if (!(await Auth.hasHardwareAsync()))
      return "No biometric sensor detected on this phone.";
    if (!(await Auth.isEnrolledAsync()))
      return "Set up a fingerprint or face in your phone settings first.";
    if (
      !(await Store.isAvailableAsync()) ||
      !Store.canUseBiometricAuthentication()
    )
      return "Protected storage can’t use the current biometrics. Try an enrolled fingerprint or a standalone build.";
    return "";
  } catch {
    return "Biometric access could not be checked. Use your master password.";
  }
}
async function recover(id: string) {
  if (await biometricIssue()) throw new Error("Unavailable");
  const raw = await Store.getItemAsync(keyName(id), options);
  if (!raw || !/^[0-9a-f]{64}$/.test(raw)) throw new Error("Missing key");
  return hexToBytes(raw);
}
export const service = new VaultService(
  {
    ...sqlite(
      testing,
      (name) => openDatabaseAsync(name, { useNewConnection: true }),
      testing ? deleteDatabaseAsync : undefined,
    ),
    random: (size) => getRandomValues(new Uint8Array(size)),
    deriveV1: androidKdf
      ? (input, salt) => androidKdf.deriveV1(input, salt)
      : undefined,
    recover,
    async enroll(id, key) {
      if (await biometricIssue()) throw new Error("Unavailable");
      await Store.setItemAsync(keyName(id), bytesToHex(key), options);
      // On iOS creation alone does not prompt. Verify a protected read.
      if (Platform.OS === "ios") {
        const read = await recover(id);
        try {
          if (!equalBytes(read, key)) throw new Error("Invalid key");
        } finally {
          read.fill(0);
        }
      }
    },
    revoke: (id) => Store.deleteItemAsync(keyName(id), options),
  },
  testing || process.env.EXPO_PUBLIC_FOLD_TEST === "1"
    ? "fictional-test"
    : "standard",
);
export async function protect() {
  await Screen.preventScreenCaptureAsync("fold");
  if (Platform.OS === "ios") await Screen.enableAppSwitcherProtectionAsync(1);
}

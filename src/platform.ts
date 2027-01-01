// Web and Node retain only the original fictional demo. Metro resolves
// platform.native.ts for both Android and iOS.
import type { VaultService } from "./domain/vault";
export const service: VaultService | null = null;
export const testing = false;
export async function writeClipboard(): Promise<"demo"> {
  return "demo";
}
export async function protect() {
  return;
}
export async function biometricIssue() {
  return "Demo only";
}

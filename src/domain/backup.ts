/**
 * Planned Phase 2 boundary. No network adapter is installed.
 * A transport accepts only sealed bytes from a reviewed native envelope service.
 * This TypeScript brand documents the boundary. It does not perform encryption.
 */
declare const sealed: unique symbol;
export type SealedSnapshot = Uint8Array & { readonly [sealed]: true };
export interface BackupTransport {
  upload(
    snapshot: SealedSnapshot,
    signal: AbortSignal,
  ): Promise<{ version: string }>;
  download(version: string, signal: AbortSignal): Promise<Uint8Array>;
  close(): Promise<void>;
}
export type TransferIntent = "back-up-now" | "restore";
/** Open only from the two explicit Settings actions, never from app startup. */
export type ConnectForTransfer = (
  intent: TransferIntent,
  signal: AbortSignal,
) => Promise<BackupTransport>;

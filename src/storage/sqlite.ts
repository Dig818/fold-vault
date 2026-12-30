import type { SQLiteDatabase } from "expo-sqlite";
import { bytesToHex } from "@noble/hashes/utils.js";
import { header } from "../domain/crypto";
import type { Device } from "../domain/vault";

type Data = Pick<Device, "list" | "put" | "write" | "read" | "deleteTestVault">;
// The profile picker requires a small public directory. Only aliases, wrapped
// keys, salts, random IDs and lockout / biometric status live there.
export type Connection = Pick<
  SQLiteDatabase,
  "closeAsync" | "getFirstAsync" | "getAllAsync" | "runAsync" | "execAsync"
>;
export function sqlite(
  go: boolean,
  open: (file: string) => Promise<Connection>,
  remove?: (file: string) => Promise<void>,
): Data {
  const prefix = go ? "fold-go-test-v1-" : "fold-v1-";
  async function connection<T>(
    name: string,
    fn: (db: Connection) => Promise<T>,
  ) {
    const db = await open(prefix + name + ".db");
    try {
      return await fn(db);
    } finally {
      await db.closeAsync();
    }
  }
  function directory<T>(fn: (db: Connection) => Promise<T>) {
    return connection("profiles", async (db) => {
      await db.execAsync(
        "CREATE TABLE IF NOT EXISTS profiles(id TEXT PRIMARY KEY, alias TEXT UNIQUE COLLATE NOCASE, info TEXT NOT NULL)",
      );
      return fn(db);
    });
  }
  function vault<T>(
    id: string,
    key: Uint8Array,
    fn: (db: Connection) => Promise<T>,
  ) {
    if (!/^[a-f0-9]{32}$/.test(id) || key.length !== 32)
      throw new Error("Invalid vault");
    return connection(id + ".vault", async (db) => {
      if (!go) {
        // Only the fixed-length hex key is interpolated. SQLite silently
        // ignores unsupported PRAGMAs, so check the actual cipher engine.
        await db.execAsync(`PRAGMA key = "x'${bytesToHex(key)}'"`);
        const row = await db.getFirstAsync<{ cipher_version: string }>(
          "PRAGMA cipher_version",
        );
        if (!row?.cipher_version) throw new Error("Missing SQLCipher");
        await db.getFirstAsync("SELECT count(*) FROM sqlite_master");
      }
      return fn(db);
    });
  }
  return {
    deleteTestVault:
      go && remove
        ? async (id) => {
            if (!/^[a-f0-9]{32}$/.test(id)) throw new Error("Invalid vault");
            // Keep the directory row until cleanup succeeds. Reopen and close
            // first so a retry also works after an interrupted file deletion.
            await connection(id + ".vault", async () => {});
            await remove(prefix + id + ".vault.db");
            await directory(async (db) => {
              const result = await db.runAsync(
                "DELETE FROM profiles WHERE id=?",
                id,
              );
              if (result.changes !== 1) throw new Error("Missing test profile");
            });
          }
        : undefined,
    list: () =>
      directory(async (db) => {
        const rows = await db.getAllAsync<{ id: string; info: string }>(
          "SELECT id,info FROM profiles ORDER BY rowid",
        );
        return rows.map((row) => {
          const h = header.parse(JSON.parse(row.info));
          if (h.id !== row.id) throw new Error("Profile mismatch");
          return h;
        });
      }),
    put: (h, create) =>
      directory(async (db) => {
        const result = await db.runAsync(
          create
            ? "INSERT INTO profiles(alias,info,id) VALUES (?,?,?)"
            : "UPDATE profiles SET alias=?,info=? WHERE id=?",
          h.name,
          JSON.stringify(header.parse(h)),
          h.id,
        );
        if (result.changes !== 1) throw new Error("Profile update failed");
      }),
    read: (id, key) =>
      vault(id, key, async (db) => {
        const row = await db.getFirstAsync<{ box: string }>(
          "SELECT box FROM vault WHERE id=1",
        );
        if (!row) throw new Error("Missing vault");
        return row.box;
      }),
    write: (id, key, box, create) =>
      vault(id, key, async (db) => {
        if (create)
          await db.execAsync(
            "CREATE TABLE vault(id INTEGER PRIMARY KEY CHECK(id=1), box TEXT NOT NULL)",
          );
        const r = await db.runAsync(
          create
            ? "INSERT INTO vault(id,box) VALUES (1,?)"
            : "UPDATE vault SET box=? WHERE id=1",
          box,
        );
        if (r.changes !== 1) throw new Error("Vault write failed");
      }),
  };
}

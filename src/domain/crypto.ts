import { xchacha20poly1305 } from "@noble/ciphers/chacha.js";
import { argon2idAsync } from "@noble/hashes/argon2.js";
import { hkdf } from "@noble/hashes/hkdf.js";
import { sha256 } from "@noble/hashes/sha2.js";
import { bytesToHex, hexToBytes, utf8ToBytes } from "@noble/hashes/utils.js";
import { z } from "zod";
import { entrySchema, templates, type Profile, profileName } from "./model";

export type RandomBytes = (size: number) => Uint8Array;
const format = "fold.v1";
const id = z.string().regex(/^[a-f0-9]{32}$/);
export const header = z.object({
  v: z.literal(1),
  id,
  name: profileName,
  salt: id,
  wrapped: z.string().regex(/^[a-f0-9]{144}$/),
  biometric: z.boolean(),
  failures: z.number().int().min(0).max(4),
  until: z.number().int().nonnegative(),
});
export type Header = z.infer<typeof header>;
const entry = entrySchema.safeExtend({
  id: z.string().min(1),
  type: z.enum(
    Object.keys(templates) as [
      keyof typeof templates,
      ...(keyof typeof templates)[],
    ],
  ),
  pinned: z.boolean(),
});
const body = z.object({
  simple: z.boolean(),
  items: z.array(z.object({ id: z.string(), box: z.string() })),
});
export function newId(random: RandomBytes) {
  return bytesToHex(random(16));
}
export function subkey(key: Uint8Array, purpose: "database" | "records") {
  return hkdf(sha256, key, undefined, utf8ToBytes(format + "." + purpose), 32);
}
export type DeriveV1 = (
  password: Uint8Array,
  salt: Uint8Array,
) => Promise<Uint8Array>;
export async function derive(
  password: string,
  salt: string,
  native?: DeriveV1,
) {
  const input = utf8ToBytes(password);
  try {
    const saltBytes = hexToBytes(salt);
    if (native) {
      const key = await native(input, saltBytes);
      if (!(key instanceof Uint8Array) || key.length !== 32)
        throw new Error("Invalid native key result");
      return key;
    }
    // Fixed v1 cost. Never take memory or iteration counts from disk.
    return await argon2idAsync(input, saltBytes, {
      m: 19456,
      t: 2,
      p: 1,
      dkLen: 32,
      asyncTick: 15,
    });
  } finally {
    input.fill(0);
  }
}
function seal(
  random: RandomBytes,
  key: Uint8Array,
  aad: string,
  plain: Uint8Array,
) {
  const nonce = random(24);
  const ct = xchacha20poly1305(key, nonce, utf8ToBytes(aad)).encrypt(plain);
  return bytesToHex(nonce) + bytesToHex(ct);
}
function open(key: Uint8Array, aad: string, box: string) {
  return xchacha20poly1305(
    key,
    hexToBytes(box.slice(0, 48)),
    utf8ToBytes(aad),
  ).decrypt(hexToBytes(box.slice(48)));
}
function binding(h: Pick<Header, "id" | "name" | "salt">) {
  return JSON.stringify([format, "master", h.id, h.name, h.salt]);
}
export function wrap(
  random: RandomBytes,
  kek: Uint8Array,
  h: Pick<Header, "id" | "name" | "salt">,
  key: Uint8Array,
) {
  return seal(random, kek, binding(h), key);
}
export function unwrap(kek: Uint8Array, h: Header) {
  return open(kek, binding(h), h.wrapped);
}
function pack(
  random: RandomBytes,
  key: Uint8Array,
  aad: string,
  value: unknown,
) {
  const bytes = utf8ToBytes(JSON.stringify(value));
  try {
    return seal(random, key, aad, bytes);
  } finally {
    bytes.fill(0);
  }
}
function unpack(key: Uint8Array, aad: string, box: string): unknown {
  const bytes = open(key, aad, box);
  try {
    return JSON.parse(new TextDecoder().decode(bytes));
  } finally {
    bytes.fill(0);
  }
}
// Authenticate membership and ordering as well as individual credentials.
export function encode(random: RandomBytes, key: Uint8Array, p: Profile) {
  const k = subkey(key, "records");
  const context = JSON.stringify([format, p.id, p.name]);
  try {
    const items = p.items.map((e) => ({
      id: e.id,
      box: pack(random, k, context + ".entry." + e.id, entry.parse(e)),
    }));
    return pack(random, k, context + ".manifest", { simple: p.simple, items });
  } finally {
    k.fill(0);
  }
}
export function decode(key: Uint8Array, h: Header, box: string): Profile {
  const k = subkey(key, "records");
  const context = JSON.stringify([format, h.id, h.name]);
  try {
    const data = body.parse(unpack(k, context + ".manifest", box));
    const items = data.items.map((row) => {
      const e = entry.parse(unpack(k, context + ".entry." + row.id, row.box));
      if (e.id !== row.id) throw new Error("Invalid record");
      return e;
    });
    return { id: h.id, name: h.name, simple: data.simple, items };
  } finally {
    k.fill(0);
  }
}

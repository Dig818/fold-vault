import {
  type Header,
  type RandomBytes,
  type DeriveV1,
  encode,
  decode,
  newId,
  derive,
  wrap,
  unwrap,
  subkey,
  header,
} from "./crypto";
import { type Profile, profileName } from "./model";

export interface Device {
  deriveV1?: DeriveV1;
  random: RandomBytes;
  list(): Promise<Header[]>;
  put(h: Header, create: boolean): Promise<void>;
  read(id: string, dbKey: Uint8Array): Promise<string>;
  write(
    id: string,
    dbKey: Uint8Array,
    box: string,
    create: boolean,
  ): Promise<void>;
  enroll(id: string, key: Uint8Array): Promise<void>;
  recover(id: string): Promise<Uint8Array>;
  revoke(id: string): Promise<void>;
  deleteTestVault?(id: string): Promise<void>;
}
export class Denied extends Error {}
export const delayMs = 30000;
export class VaultService {
  private session?: { id: string; key: Uint8Array };
  private epoch = 0;
  private busy = false;
  readonly minimumLength: number;
  constructor(
    private device: Device,
    mode: "standard" | "fictional-test" = "standard",
  ) {
    this.minimumLength = mode === "fictional-test" ? 8 : 15;
  }
  list() {
    return this.device.list();
  }
  lock() {
    ++this.epoch;
    this.session?.key.fill(0);
    this.session = undefined;
  }
  private async exclusive<T>(fn: (check: () => void) => Promise<T>) {
    if (this.busy) throw new Denied("Please wait for the previous action.");
    this.busy = true;
    const epoch = this.epoch;
    const check = () => {
      if (epoch !== this.epoch) throw new Denied("Unlock again.");
    };
    try {
      return await fn(check);
    } finally {
      this.busy = false;
    }
  }
  private async persist(p: Profile, key: Uint8Array, create = false) {
    const database = subkey(key, "database");
    try {
      await this.device.write(
        p.id,
        database,
        encode(this.device.random, key, p),
        create,
      );
    } finally {
      database.fill(0);
    }
  }
  create(input: string, password: string, simple: boolean) {
    return this.exclusive(async (check) => {
      if (this.session) throw new Denied("Lock first.");
      const name = profileName.parse(input);
      if (Array.from(password).length < this.minimumLength || !password.trim())
        throw new Denied("Use at least " + this.minimumLength + " characters.");
      if (
        (await this.list()).some(
          (h) => h.name.toLowerCase() === name.toLowerCase(),
        )
      )
        throw new Denied("Choose another profile name.");
      check();
      const random = this.device.random;
      const p: Profile = { id: newId(random), name, simple, items: [] };
      const salt = newId(random);
      const kek = await derive(password, salt, this.device.deriveV1);
      let key: Uint8Array | undefined;
      try {
        check();
        key = random(32);
        const info = { id: p.id, name, salt };
        const h = header.parse({
          ...info,
          v: 1,
          wrapped: wrap(random, kek, info, key),
          biometric: false,
          failures: 0,
          until: 0,
        });
        await this.persist(p, key, true);
        await this.device.put(h, true);
        check();
        this.session = { id: p.id, key };
        key = undefined;
        return p;
      } finally {
        kek.fill(0);
        key?.fill(0);
      }
    });
  }
  unlock(id: string, password: string | null) {
    return this.exclusive(async (check) => {
      if (this.session) throw new Denied("Lock first.");
      const h = (await this.list()).find((h) => h.id === id);
      if (!h || h.until > Date.now())
        throw new Denied("Wait before trying again.");
      check();
      let key: Uint8Array | undefined;
      try {
        if (password === null) {
          if (!h.biometric) throw new Denied("Use your master password.");
          try {
            key = await this.device.recover(id);
          } catch {
            throw new Denied(
              "Biometric unlock unavailable or canceled. Use your master password.",
            );
          }
        } else {
          const kek = await derive(password, h.salt, this.device.deriveV1);
          try {
            check();
            try {
              key = unwrap(kek, h);
            } catch {
              const blocked = h.failures >= 4;
              await this.device.put(
                {
                  ...h,
                  failures: blocked ? 0 : h.failures + 1,
                  until: blocked ? Date.now() + delayMs : 0,
                },
                false,
              );
              throw new Denied(
                blocked
                  ? "Five failed attempts. Please wait."
                  : "Could not unlock. Check your master password.",
              );
            }
          } finally {
            kek.fill(0);
          }
        }
        check();
        const database = subkey(key, "database");
        let p: Profile;
        try {
          const box = await this.device.read(id, database);
          check();
          p = decode(key, h, box);
        } finally {
          database.fill(0);
        }
        if (h.failures || h.until)
          await this.device.put({ ...h, failures: 0, until: 0 }, false);
        check();
        this.session = { id, key };
        key = undefined;
        return p;
      } finally {
        key?.fill(0);
      }
    });
  }
  deleteTestVault(id: string, name: string) {
    return this.exclusive(async (check) => {
      if (this.session || !this.device.deleteTestVault)
        throw new Denied("Test vault deletion unavailable.");
      const h = (await this.list()).find((row) => row.id === id);
      check();
      if (!h || h.name !== name)
        throw new Denied("Check the selected profile.");
      // Once deletion starts, finish cleanup even if the app locks again.
      await this.device.revoke(id);
      await this.device.deleteTestVault(id);
    });
  }
  save(p: Profile) {
    return this.exclusive(async (check) => {
      if (!this.session || p.id !== this.session.id)
        throw new Denied("Unlock this profile first.");
      await this.persist(p, this.session.key);
      check();
    });
  }
  biometrics(enabled: boolean) {
    return this.exclusive(async (check) => {
      const s = this.session;
      if (!s) throw new Denied("Unlock first.");
      const h = (await this.list()).find((h) => h.id === s.id);
      check();
      if (!h || h.biometric === enabled) return;
      if (enabled) {
        try {
          await this.device.enroll(s.id, s.key);
          check();
          await this.device.put({ ...h, biometric: true }, false);
        } catch {
          await this.device.revoke(s.id);
          throw new Denied(
            "Biometrics unavailable or canceled. Keep using your master password.",
          );
        }
      } else {
        await this.device.revoke(s.id);
        await this.device.put({ ...h, biometric: false }, false);
      }
      check();
    });
  }
}

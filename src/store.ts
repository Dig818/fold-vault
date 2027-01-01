import { create } from "zustand";
import {
  service,
  biometricIssue,
  protect,
  testing,
  writeClipboard,
} from "./platform";
import { createCopy, type CopyNotice } from "./copy";
import { Denied } from "./domain/vault";
import type { Header } from "./domain/crypto";
import { examples } from "./demo/fixtures";
import {
  profileName,
  entrySchema,
  type Entry,
  type Profile,
} from "./domain/model";
export type Page =
  | "Unlock"
  | "Vault"
  | "Profiles"
  | "Settings"
  | "Detail"
  | "Editor"
  | "Recovery"
  | "Generator";
type State = {
  ready: boolean;
  busy: boolean;
  message: string;
  revision: number;
  idle: number;
  headers: Pick<Header, "id" | "biometric" | "until">[];
  enrolling?: boolean;
  biometricIssue: string;
  setup?: { name: string; simple: boolean };
  copies: Record<string, { time: string; items: Entry[] } | undefined>;
  profiles: Profile[];
  active: string;
  locked: boolean;
  page: Page;
  entry?: string;
  light: boolean;
  limit: number;
  notice?: CopyNotice;
};
type Operations = {
  initialize: () => Promise<void>;
  startSetup: () => void;
  refreshBiometrics: () => Promise<void>;
  deleteTestVault: (id: string, name: string) => Promise<void>;
  enter: (
    password: string | null,
    name?: string,
    simple?: boolean,
  ) => Promise<void>;
  biometric: (enabled: boolean) => Promise<void>;
  backupDemo: () => void;
  restoreDemo: () => boolean;
  open: (page: Page, entry?: string) => void;
  lock: () => void;
  unlock: () => void;
  switchTo: (id: string) => void;
  addProfile: (name: string, simple: boolean) => boolean;
  save: (draft: Entry) => boolean | Promise<boolean>;
  pin: (id: string) => void;
  simple: () => void;
  copy: ReturnType<typeof createCopy>;
};
const empty: Profile = { id: "", name: "", simple: false, items: [] };
export const current = (s: State) =>
  s.profiles.find((p) => p.id === s.active) ?? empty;
const picker = (headers: Header[]) => ({
  profiles: headers.map(
    ({ id, name }) => ({ id, name, items: [], simple: false }) as Profile,
  ),
  headers: headers.map(({ id, biometric, until }) => ({
    id,
    biometric,
    until,
  })),
});
const locked = {
  page: "Unlock" as const,
  locked: true,
  entry: undefined,
  notice: undefined,
};
export const useVault = create<State & Operations>((set, get) => {
  let epoch = 0;
  const update = (fn: (p: Profile) => Profile, entry?: string) => {
    const s = get();
    if (s.locked || s.busy) return false;
    const p = fn(current(s)),
      token = epoch;
    const commit = () => {
      if (token !== epoch) return false;
      set({
        profiles: s.profiles.map((old) => (old.id === p.id ? p : old)),
        ...(entry ? { page: "Detail" as const, entry } : {}),
        message: "",
      });
      return true;
    };
    if (!service) return commit();
    set({ busy: true, message: "" });
    return service
      .save(p)
      .then(commit)
      .catch(() => {
        if (token === epoch)
          set({ message: "Save failed. Check device storage and try again." });
        return false;
      })
      .finally(() => set({ busy: false }));
  };
  return {
    ready: !service,
    busy: false,
    message: "",
    revision: 0,
    idle: 300,
    headers: [],
    biometricIssue: "Checking biometric access…",
    startSetup: () => {
      const s = get();
      if (!service || !s.ready || !s.locked || s.busy || s.enrolling) return;
      s.lock();
      set({ setup: { name: "", simple: false } });
    },
    refreshBiometrics: async () => {
      if (service) set({ biometricIssue: await biometricIssue() });
    },
    deleteTestVault: async (id, name) => {
      const s = get();
      if (
        !testing ||
        !service ||
        !s.ready ||
        s.busy ||
        !s.locked ||
        s.page !== "Unlock" ||
        s.setup ||
        s.enrolling ||
        !id ||
        id !== s.active ||
        name !== current(s).name
      )
        return;
      set({ busy: true, message: "" });
      try {
        await service.deleteTestVault(id, name);
        s.lock();
        const data = picker(await service.list());
        set({
          ...data,
          active: data.profiles[0]?.id ?? "",
          message: "Test vault deleted.",
        });
      } catch {
        s.lock();
        set({
          ready: false,
          message:
            "Could not confirm deletion. Reload the profile list and check before retrying.",
        });
      } finally {
        set({ busy: false });
      }
    },
    initialize: async () => {
      if (!service || get().busy || get().ready) return;
      set({ busy: true, message: "" });
      try {
        await protect();
        const data = picker(await service.list());
        set({
          ...data,
          active: data.profiles[0]?.id ?? "",
          ready: true,
          biometricIssue: await biometricIssue(),
        });
      } catch {
        set({
          message:
            "Could not start the protected vault. Check your build and storage.",
        });
      } finally {
        set({ busy: false });
      }
    },
    enter: async (password, name, simple) => {
      const s = get(),
        token = epoch;
      if (!service || !s.ready || !s.locked || s.busy) return;
      set({ busy: true, message: "" });
      try {
        const p =
          name !== undefined
            ? await service.create(name, password ?? "", !!simple)
            : await service.unlock(s.active, password);
        if (token !== epoch) return;
        if (s.enrolling && password !== null && name === undefined)
          await service.biometrics(true);
        const data = picker(await service.list());
        if (token !== epoch) return;
        set({
          ...data,
          profiles: data.profiles.map((v) => (v.id === p.id ? p : v)),
          active: p.id,
          setup: undefined,
          enrolling: false,
          locked: false,
          page: s.enrolling ? "Settings" : "Vault",
        });
      } catch (e) {
        service.lock();
        try {
          const data = picker(await service.list());
          if (token === epoch)
            set({
              ...data,
              active: s.active || data.profiles[0]?.id || "",
              setup: data.profiles.some((p) => p.name === name)
                ? undefined
                : s.setup,
              message:
                e instanceof Denied
                  ? e.message
                  : "Vault unavailable. Check storage, data integrity and build support.",
            });
        } catch {
          set({
            ready: false,
            message: "Could not read the profile directory.",
          });
        }
      } finally {
        set({ busy: false });
      }
    },
    biometric: async (enabled) => {
      if (!service || get().locked || get().busy) return;
      if (enabled) {
        get().lock();
        set({ enrolling: true });
        return;
      }
      const token = epoch;
      set({ busy: true, message: "" });
      try {
        await service.biometrics(enabled);
        const { headers } = picker(await service.list());
        if (token === epoch) set({ headers });
      } catch (e) {
        if (token === epoch)
          set({
            message:
              e instanceof Denied ? e.message : "Could not update biometrics.",
          });
      } finally {
        set({ busy: false });
      }
    },
    copies: {},
    backupDemo: () => {
      const s = get();
      if (service || s.locked || s.page !== "Recovery") return;
      const p = current(s);
      set({
        copies: {
          ...s.copies,
          [p.id]: {
            time: new Date().toLocaleTimeString(),
            items: p.items.map((e) => ({
              ...e,
              fields: e.fields.map((f) => ({ ...f })),
            })),
          },
        },
      });
    },
    restoreDemo: () => {
      const s = get(),
        copy = s.copies[s.active];
      if (service || !copy || s.locked || s.page !== "Recovery") return false;
      const p = current(s),
        n = s.profiles.length + 1;
      let k = n,
        name = "";
      do {
        name = p.name.slice(0, 14) + " copy " + k++;
      } while (
        s.profiles.some((x) => x.name.toLowerCase() === name.toLowerCase())
      );
      set({
        profiles: [
          ...s.profiles,
          {
            ...p,
            id: "p" + n,
            name,
            items: copy.items.map((e, i) => ({
              ...e,
              id: "restored-" + n + "-" + i,
            })),
          },
        ],
      });
      return true;
    },
    profiles: service ? [] : examples(),
    active: service ? "" : "p1",
    ...locked,
    light: false,
    limit: 30,
    open: (page, entry) => {
      const s = get();
      if (page === "Unlock") {
        s.lock();
        return;
      }
      if (
        s.busy ||
        (service && (page === "Recovery" || page === "Generator")) ||
        (s.locked && page !== "Profiles")
      )
        return;
      if (entry && !current(s).items.some((e) => e.id === entry)) return;
      set({
        page,
        entry,
        notice: undefined,
        message: "",
        revision: s.revision + Number(page !== s.page || entry !== s.entry),
      });
    },
    lock: () => {
      epoch++;
      service?.lock();
      const s = get();
      set({
        ...locked,
        revision: s.revision + 1,
        setup: undefined,
        enrolling: false,
        message: "",
        ...(service
          ? {
              profiles: s.profiles.map((p) => ({
                ...p,
                items: [],
                simple: false,
              })),
              copies: {},
            }
          : {}),
      });
    },
    unlock: () => {
      if (!service) set({ locked: false, page: "Vault", entry: undefined });
    },
    switchTo: (id) => {
      if (!get().busy && get().profiles.some((p) => p.id === id)) {
        get().lock();
        set({ active: id });
      }
    },
    addProfile: (input, simple) => {
      const result = profileName.safeParse(input),
        s = get();
      if (
        (s.locked && (!service || !s.ready || s.page !== "Profiles")) ||
        s.busy ||
        !result.success ||
        s.profiles.some(
          (p) => p.name.toLowerCase() === result.data.toLowerCase(),
        )
      )
        return false;
      if (service) {
        s.lock();
        set({ setup: { name: result.data, simple } });
        return true;
      }
      const id = "p" + (s.profiles.length + 1);
      set({
        ...locked,
        active: id,
        profiles: [...s.profiles, { name: result.data, id, simple, items: [] }],
      });
      return true;
    },
    save: (draft) => {
      const s = get(),
        p = current(s),
        valid = entrySchema.safeParse(draft);
      if (
        !valid.success ||
        s.locked ||
        s.page !== "Editor" ||
        draft.id !== (s.entry || "")
      )
        return false;
      const id = draft.id || p.id + "-item-" + p.items.length;
      const e = { ...draft, ...valid.data, id };
      return update(
        (old) => ({
          ...old,
          items: draft.id
            ? old.items.map((a) => (a.id === id ? e : a))
            : [...old.items, e],
        }),
        id,
      );
    },
    pin: (id) =>
      update((p) => ({
        ...p,
        items: p.items.map((e) =>
          e.id === id ? { ...e, pinned: !e.pinned } : e,
        ),
      })),
    simple: () => update((p) => ({ ...p, simple: !p.simple })),
    copy: createCopy(get, (notice) => set({ notice }), writeClipboard),
  };
});

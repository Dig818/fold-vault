import { create } from "zustand";
import { examples } from "./fixtures";
import {
  profileName,
  entrySchema,
  type Entry,
  type Profile,
} from "../domain/model";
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
  copies: Record<string, { time: string; items: Entry[] } | undefined>;
  profiles: Profile[];
  active: string;
  locked: boolean;
  page: Page;
  entry?: string;
  light: boolean;
  limit: number;
  notice?: { label: string; end: number };
};
type Operations = {
  backupDemo: () => void;
  restoreDemo: () => boolean;
  open: (page: Page, entry?: string) => void;
  lock: () => void;
  unlock: () => void;
  switchTo: (id: string) => void;
  addProfile: (name: string, simple: boolean) => boolean;
  save: (draft: Entry) => boolean;
  pin: (id: string) => void;
  simple: () => void;
  copy: (label: string) => void;
};
export const current = (s: State) => s.profiles.find((p) => p.id === s.active)!;
const locked = {
  page: "Unlock" as const,
  locked: true,
  entry: undefined,
  notice: undefined,
};
export const useVault = create<State & Operations>((set, get) => {
  const update = (fn: (p: Profile) => Profile) =>
    set((s) =>
      s.locked
        ? {}
        : { profiles: s.profiles.map((p) => (p.id === s.active ? fn(p) : p)) },
    );
  return {
    copies: {},
    backupDemo: () => {
      const s = get();
      if (s.locked || s.page !== "Recovery") return;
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
      if (!copy || s.locked || s.page !== "Recovery") return false;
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
    profiles: examples(),
    active: "p1",
    ...locked,
    light: false,
    limit: 30,
    open: (page, entry) => {
      const s = get();
      if (page === "Unlock") {
        set(locked);
        return;
      }
      if (s.locked && page !== "Profiles") return;
      if (entry && !current(s).items.some((e) => e.id === entry)) return;
      set({ page, entry, notice: undefined });
    },
    lock: () => set(locked),
    unlock: () => set({ locked: false, page: "Vault", entry: undefined }),
    switchTo: (id) => {
      if (get().profiles.some((p) => p.id === id))
        set({ ...locked, active: id });
    },
    addProfile: (input, simple) => {
      const result = profileName.safeParse(input),
        s = get();
      if (
        s.locked ||
        !result.success ||
        s.profiles.some(
          (p) => p.name.toLowerCase() === result.data.toLowerCase(),
        )
      )
        return false;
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
      update((old) => ({
        ...old,
        items: draft.id
          ? old.items.map((a) => (a.id === id ? e : a))
          : [...old.items, e],
      }));
      set({ page: "Detail", entry: id });
      return true;
    },
    pin: (id) =>
      update((p) => ({
        ...p,
        items: p.items.map((e) =>
          e.id === id ? { ...e, pinned: !e.pinned } : e,
        ),
      })),
    simple: () => update((p) => ({ ...p, simple: !p.simple })),
    copy: (label) => {
      if (!get().locked)
        set({ notice: { label, end: Date.now() + get().limit * 1000 } });
    },
  };
});

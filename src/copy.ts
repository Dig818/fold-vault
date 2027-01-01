import type { Entry, Field, Profile } from "./domain/model";

export type CopyResult = "copied" | "failed" | "unsupported" | "demo";
export type CopyNotice = { result: CopyResult; end: number };
type View = {
  locked: boolean;
  active: string;
  profiles: Profile[];
  page: string;
  entry?: string;
  revision: number;
  limit: number;
};

export function copyTarget(entry: Entry, field: Field) {
  const same = entry.fields.filter((f) => f.value && f.label === field.label);
  const suffix = same.length > 1 ? " " + (same.indexOf(field) + 1) : "";
  return field.label + suffix;
}

// Entry and field identities are the handles from the rendered immutable
// snapshot. A replaced entry or a lookalike label cannot redirect a write.
export function createCopy(
  read: () => View,
  publish: (notice?: CopyNotice) => void,
  write: (value: string) => Promise<CopyResult>,
) {
  let latest = 0;
  let tail = Promise.resolve();
  return (entry: Entry, field: Field) => {
    const { active, revision, page } = read();
    function valid() {
      const s = read();
      if (
        s.locked ||
        s.active !== active ||
        s.revision !== revision ||
        s.page !== page
      )
        return false;
      if (page !== "Vault" && !(page === "Detail" && s.entry === entry?.id))
        return false;
      const items = s.profiles.find((p) => p.id === active)?.items;
      return (
        !!entry &&
        !!field?.value &&
        !!items?.includes(entry) &&
        entry.fields.includes(field)
      );
    }
    if (!valid()) return Promise.resolve();
    const id = ++latest;
    publish();
    // Serialize OS calls. Skip superseded requests that haven't dispatched.
    tail = tail.then(async () => {
      if (id !== latest || !valid()) return;
      let result: CopyResult;
      try {
        result = await write(field.value);
      } catch {
        result = "failed";
      }
      if (id !== latest || !valid()) return;
      const duration = result === "demo" ? read().limit * 1000 : 3000;
      publish({ result, end: Date.now() + duration });
    });
    return tail;
  };
}

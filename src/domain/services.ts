import { blank, type Field, type Template } from "./model";

// A choice supplies defaults only. No service identifier is stored.
export const services = [
  { name: "Google", type: "Login", icon: "google" },
  { name: "Instagram", type: "Login", icon: "instagram" },
  { name: "Facebook", type: "Login", icon: "facebook" },
  { name: "GitHub", type: "Developer", icon: "github" },
  { name: "MeroShare", type: "Trading", icon: "shares" },
  { name: "eSewa", type: "Login", icon: "wallet" },
] as const;
export type ServiceChoice = (typeof services)[number];

export function serviceFor(title: string) {
  const name = title.trim().toLowerCase();
  return services.find((s) => s.name.toLowerCase() === name);
}

export function newDraft(type: Template, title = "") {
  return {
    id: "",
    title: title.trim(),
    type,
    pinned: false,
    fields: blank(type),
  };
}

// Render login identifiers before passwords without changing field order on disk.
const primary: Record<Template, string[]> = {
  Login: ["Username or email", "Password"],
  Developer: ["Username", "Password"],
  Trading: ["Username", "Password", "BOID"],
  Cards: ["Cardholder", "Card number", "Expiry", "CVV"],
  "Wi-Fi": ["SSID", "Wi-Fi password"],
  Custom: [],
};
export function fieldGroups(type: Template, fields: Field[]) {
  const labels = primary[type];
  const main: number[] = [],
    extra: number[] = [];
  fields.forEach((f, i) => {
    if (type === "Custom" || labels.includes(f.label) || f.value) main.push(i);
    else extra.push(i);
  });
  const rank = (i: number) => {
    const index = labels.indexOf(fields[i].label);
    return index < 0 ? labels.length : index;
  };
  main.sort((a, b) => rank(a) - rank(b));
  return { main, extra };
}

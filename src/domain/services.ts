import { blank, type Entry, type Field, type Template } from "./model";

// A choice supplies defaults only. No service identifier is stored.
export const services = [
  { name: "Google", type: "Login", icon: "google" },
  { name: "Instagram", type: "Login", icon: "instagram" },
  { name: "Facebook", type: "Login", icon: "facebook" },
  { name: "GitHub", type: "Developer", icon: "github" },
  { name: "MeroShare", type: "Trading", icon: "shares" },
  { name: "TMS", type: "Trading", icon: "broker" },
  { name: "eSewa", type: "Login", icon: "wallet" },
] as const;
export type ServiceChoice = (typeof services)[number];

export function serviceFor(title: string) {
  const name = title.trim().toLowerCase();
  if (/^tms\s+\d+$/.test(name)) return services.find((s) => s.name === "TMS");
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
function primaryLabels(type: Template, title: string) {
  const service = serviceFor(title)?.name;
  if (type === "Trading") {
    if (service === "TMS")
      return ["Broker No.", "Client ID", "Password", "TMS URL"];
    if (service === "MeroShare")
      return ["DP / Demat", "Username", "Password", "Transaction PIN"];
  }
  return primary[type];
}

export function fieldGroups(
  type: Template,
  fields: Field[],
  title = "",
  includeFilled = true,
) {
  const labels = primaryLabels(type, title);
  const main: number[] = [],
    extra: number[] = [];
  fields.forEach((f, i) => {
    if (
      type === "Custom" ||
      labels.includes(f.label) ||
      (includeFilled && f.value)
    )
      main.push(i);
    else extra.push(i);
  });
  const rank = (i: number) => {
    const index = labels.indexOf(fields[i].label);
    return index < 0 ? labels.length : index;
  };
  main.sort((a, b) => rank(a) - rank(b));
  return { main, extra };
}

export function detailGroups(entry: Pick<Entry, "type" | "title" | "fields">) {
  const { type, title, fields } = entry;
  const { main, extra } = fieldGroups(type, fields, title, false);
  const filled = (i: number) => !!fields[i].value;
  const first = main.filter(filled);
  const rest = extra.filter(filled);
  if (!first.length) return [{ title: "Details", indices: rest }];
  const heading =
    type === "Cards"
      ? "Card details"
      : type === "Wi-Fi"
        ? "Wi-Fi"
        : type === "Custom"
          ? "Details"
          : "Sign-in";
  return [
    { title: heading, indices: first },
    ...(rest.length ? [{ title: "More details", indices: rest }] : []),
  ];
}

// Only change presentation. Custom names and stored template labels stay intact.
export function fieldTitle(
  entry: { title: string; type: Template },
  label: string,
) {
  const service = serviceFor(entry.title)?.name;
  if (entry.type === "Custom") return label;
  if (label === "URL") return "Website";
  if (
    entry.type === "Login" &&
    service === "eSewa" &&
    label === "Username or email"
  )
    return "Mobile number or email";
  if (entry.type === "Trading") {
    if (label === "Broker No.") return "Broker number";
    if (label === "TMS URL") return "TMS website";
    if (label === "Password" && service === "MeroShare")
      return "Login password";
    if (label === "Username" && service === "TMS")
      return "Username (if different)";
  }
  if (entry.type === "Cards" && label === "MPIN") return "Bank or wallet PIN";
  return label;
}
export function fieldExample(label: string) {
  switch (label) {
    case "URL":
    case "TMS URL":
    case "Admin URL":
      return "example.com";
    case "Email":
    case "Username or email":
      return "name@example.com";
    case "Broker No.":
      return "58";
    case "Client ID":
      return "00123456";
    case "Expiry":
      return "MM/YY";
    default:
      return undefined;
  }
}

import { z } from "zod";
export const profileName = z
  .string()
  .trim()
  .min(1, "Enter a name")
  .max(28, "Use 28 characters or fewer");
export const fieldSchema = z.object({
  label: z.string().trim().min(1),
  value: z.string(),
  kind: z.enum(["text", "secret", "url", "date", "note"]),
});
export type Field = z.infer<typeof fieldSchema>;
export const entrySchema = z
  .object({
    title: z.string().trim().min(1).max(50),
    fields: z.array(fieldSchema).min(1),
  })
  .refine(
    (v) => v.fields.some((f) => f.value.trim()),
    "Add at least one value",
  );
export type Entry = {
  id: string;
  title: string;
  fields: Field[];
  type: Template;
  pinned: boolean;
};
export type Profile = {
  id: string;
  name: string;
  simple: boolean;
  items: Entry[];
};
export const templates = {
  Trading: [
    "Password",
    "Transaction PIN",
    "Username",
    "BOID",
    "Broker No.",
    "Client ID",
    "DP / Demat",
    "TMS URL",
    "Email",
    "Recovery notes",
  ],
  Cards: [
    "Card number",
    "CVV",
    "MPIN",
    "Bank or wallet",
    "Cardholder",
    "Expiry",
    "Billing notes",
  ],
  "Wi-Fi": [
    "Wi-Fi password",
    "Router password",
    "SSID",
    "Security",
    "Router login",
    "Admin URL",
    "Room",
  ],
  Developer: [
    "Password",
    "Username",
    "Email",
    "Recovery codes",
    "PAT or SSH notes",
    "TOTP seed",
  ],
  Login: ["Password", "Username or email", "URL", "Notes"],
  Custom: ["Password", "Username"],
} as const;
export type Template = keyof typeof templates;
export function blank(type: Template): Field[] {
  return templates[type].map((label) => ({
    label,
    value: "",
    kind: /password|PIN|CVV|Card number|Recovery|PAT|TOTP/i.test(label)
      ? "secret"
      : label.includes("URL")
        ? "url"
        : label.includes("notes")
          ? "note"
          : "text",
  }));
}
export const mainField = (e: Entry) =>
  e.fields.find((f) => f.kind === "secret" && f.value) ||
  e.fields.find((f) => f.value)!;
export function identifier(e: Entry) {
  const get = (label: string) =>
    e.fields.find(
      (f) => f.kind === "text" && f.label === label && f.value.trim(),
    )?.value;
  if (e.type === "Cards") {
    const number = e.fields.find(
      (f) => f.label === "Card number" && f.kind === "secret",
    );
    if (number?.value) return "•••• " + cardSuffix(number.value);
    return get("Bank or wallet") || get("Cardholder") || "Payment card";
  }
  if (e.type === "Wi-Fi") return get("SSID") || "Wi-Fi";
  if (e.type === "Trading") {
    const broker = get("Broker No."),
      client = get("Client ID");
    if (client && (/^TMS\b/i.test(e.title) || !get("Username")))
      return broker
        ? "Broker " + broker + " · Client " + client
        : "Client " + client;
  }
  return (
    get("Username or email") ||
    get("Username") ||
    get("Email") ||
    (e.type === "Trading" ? get("BOID") : undefined) ||
    e.type
  );
}
export function matches(e: Entry, query: string) {
  const hay = [
    e.title,
    e.type,
    ...e.fields.filter((f) => f.kind !== "secret").map((f) => f.value),
  ]
    .join(" ")
    .toLowerCase();
  let i = 0;
  for (const c of query.toLowerCase().replace(/\s/g, "")) {
    const next = hay.indexOf(c, i);
    if (next < 0) return false;
    i = next + 1;
  }
  return true;
}
function cardSuffix(value: string) {
  const digits = value.replace(/[\s-]/g, "");
  return /^\d{12,19}$/.test(digits) ? digits.slice(-4) : "••••";
}
export const mask = (f: Field, type?: Template) =>
  f.label === "Card number" && type === "Cards"
    ? "•••• •••• •••• " + cardSuffix(f.value)
    : /PIN|CVV/.test(f.label)
      ? "•".repeat(Math.min(f.value.length, 8))
      : "••••••••••";

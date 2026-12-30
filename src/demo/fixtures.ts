import {
  blank,
  type Profile,
  type Template,
  type Entry,
} from "../domain/model";
// Fictional examples only. Values are deliberately readable in this demo.
function item(
  id: string,
  title: string,
  type: Template,
  values: string[],
  pinned = true,
): Entry {
  return {
    id,
    title,
    type,
    pinned,
    fields: blank(type).map((f, i) => ({ ...f, value: values[i] || "" })),
  };
}
export function examples(): Profile[] {
  return [
    {
      id: "p1",
      name: "Personal",
      simple: false,
      items: [
        item("ms", "MeroShare", "Trading", [
          "Pine!Sample#4827",
          "3928",
          "aarav.shrestha",
          "1301 2500 0012 3456",
          "58",
          "00123456",
          "Nabil Investment",
          "",
          "aarav@example.com",
        ]),
        item("nv", "Nabil Visa", "Cards", [
          "4242 4242 4242 4242",
          "583",
          "8204",
          "Nabil Bank",
          "Aarav Shrestha",
          "08 / 29",
          "Personal debit",
        ]),
        item("hw", "Home Wi-Fi", "Wi-Fi", [
          "Himal#Mock2082!",
          "RouterDemo#78",
          "Himal_5G",
          "WPA3",
          "aarav.admin",
          "192.168.1.1",
          "Living room",
        ]),
        item(
          "tm",
          "TMS 58",
          "Trading",
          [
            "Lali!Test#2026",
            "7031",
            "",
            "1301 2500 0012 3456",
            "58",
            "202601237",
            "",
            "tms58.example.com",
          ],
          false,
        ),
        item(
          "gh",
          "GitHub",
          "Developer",
          ["Snow!Mock#7234", "aarav-dev", "aarav@example.com", "mock1-23456"],
          false,
        ),
        item(
          "ig",
          "Instagram",
          "Login",
          ["DemoShared_81", "aarav.trails"],
          false,
        ),
      ],
    },
    {
      id: "p2",
      name: "Mum",
      simple: true,
      items: [
        item("mail", "My email", "Login", [
          "Practice!Example42",
          "maya@example.com",
        ]),
        item("home", "Wi-Fi at home", "Wi-Fi", [
          "MockGarden!27",
          "",
          "Garden_5G",
          "WPA3",
        ]),
        item(
          "fb",
          "Facebook",
          "Login",
          ["Demo!Sunrise74", "maya@example.com"],
          false,
        ),
      ],
    },
  ];
}

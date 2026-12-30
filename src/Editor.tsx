import { service } from "./platform";
import React, { useState } from "react";
import { View } from "react-native";
import {
  templates,
  blank,
  type Entry,
  type Template,
  type Field,
} from "./domain/model";
import { current, useVault } from "./store";
import { Btn, Header, T, Input, Scroll } from "./ui";
export function Editor({ entry }: { entry?: Entry }) {
  const s = useVault(),
    [type, choose] = useState<Template>(entry?.type || "Login"),
    [title, name] = useState(entry?.title || ""),
    [fields, set] = useState(entry?.fields || blank(type)),
    [error, warn] = useState("");
  const change = (i: number, v: Partial<Field>) =>
    set((old) => old.map((f, n) => (i === n ? { ...f, ...v } : f)));
  const save = async () => {
    if (
      !(await s.save({
        id: entry?.id || "",
        title,
        fields,
        type,
        pinned: entry?.pinned || false,
      }))
    )
      warn("Enter a title, a label for each field and at least one value.");
  };
  return (
    <>
      <Header
        title={entry ? "Edit entry" : "Add entry"}
        back={() => (entry ? s.open("Detail", entry.id) : s.open("Vault"))}
      />
      <Scroll>
        <T tone="warn">{current(s).name} · Use test details only.</T>
        {!entry && (
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
            {(Object.keys(templates) as Template[]).map((k) => (
              <Btn
                key={k}
                label={k}
                text={k}
                kind={type === k ? "solid" : "soft"}
                onPress={() => {
                  if (type !== k) {
                    choose(k);
                    set(blank(k));
                  }
                }}
              />
            ))}
          </View>
        )}
        <T>Entry name</T>
        <Input
          accessibilityLabel="Entry name"
          value={title}
          onChangeText={name}
          maxLength={50}
          placeholder="Example account"
        />
        {fields.map((f, i) => (
          <View key={i} style={{ gap: 6 }}>
            {type === "Custom" ? (
              <>
                <Input
                  accessibilityLabel="Field name"
                  value={f.label}
                  onChangeText={(label) => change(i, { label })}
                  placeholder="Field name"
                />
                <View
                  style={{ flexDirection: "row", flexWrap: "wrap", gap: 5 }}
                >
                  {(["text", "secret", "url", "date", "note"] as const).map(
                    (kind) => (
                      <Btn
                        key={kind}
                        label={kind}
                        text={kind}
                        kind={f.kind === kind ? "accent" : "soft"}
                        onPress={() => change(i, { kind })}
                      />
                    ),
                  )}
                </View>
              </>
            ) : (
              <T>{f.label}</T>
            )}
            <Input
              accessibilityLabel={f.label || "Value"}
              value={f.value}
              secureTextEntry={f.kind === "secret"}
              multiline={f.kind === "note"}
              onChangeText={(value) => change(i, { value })}
            />
          </View>
        ))}
        {type === "Custom" && (
          <Btn
            label="Add field"
            text="Add field"
            kind="soft"
            onPress={() =>
              set([...fields, { label: "", kind: "text", value: "" }])
            }
          />
        )}
      </Scroll>
      {!!error && <T tone="warn">{error}</T>}
      <Btn
        label={service ? "Save entry" : "Save demo entry"}
        text={service ? (s.busy ? "Saving…" : "Save entry") : "Save demo entry"}
        kind="solid"
        onPress={save}
      />
    </>
  );
}

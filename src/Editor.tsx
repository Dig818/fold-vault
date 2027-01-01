import React, { useEffect, useState, useRef } from "react";
import { BackHandler, Keyboard, View, ScrollView } from "react-native";
import { ChevronDown, ChevronUp, Plus, Trash2 } from "lucide-react-native";
import { service } from "./platform";
import { type Entry, type Field } from "./domain/model";
import {
  newDraft,
  serviceFor,
  fieldGroups,
  fieldTitle,
  fieldExample,
} from "./domain/services";
import { current, useVault } from "./store";
import { Btn, Header, T, Input, useEntrySize, useInk } from "./ui";
import { ServiceMark, ServicePicker } from "./ServicePicker";

type FieldInput = React.ComponentRef<typeof Input>;
const kinds: Record<Field["kind"], string> = {
  secret: "Hidden",
  text: "Text",
  url: "URL",
  date: "Date",
  note: "Note",
};

export function Editor({ entry }: { entry?: Entry }) {
  const s = useVault(),
    c = useInk();
  const size = useEntrySize();
  const fieldStyle = {
    minHeight: size(54),
    fontSize: size(current(s).simple ? 18 : 16),
  };
  const [initial, start] = useState(entry);
  const [draft, setDraft] = useState(entry);
  const [more, expand] = useState(false);
  const [kindMenu, menu] = useState<number>();
  const [error, warn] = useState("");
  const [discard, ask] = useState(false);
  const [removal, remove] = useState<number>();
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const controls = useRef(new Map<string, FieldInput>());
  const offsets = useRef(new Map<number, number>());
  const focus = (key: string) => {
    const index = Number(key.split(":")[1] ?? -1);
    scroll.current?.scrollTo({
      y: Math.max(0, (offsets.current.get(index) ?? 0) - 8),
      animated: false,
    });
    controls.current.get(key)?.focus();
  };
  const back = () => {
    if (s.busy) return;
    Keyboard.dismiss();
    if (entry) return s.open("Detail", entry.id);
    if (!draft) return s.open("Vault");
    start(undefined);
    setDraft(undefined);
    expand(false);
    menu(undefined);
    remove(undefined);
    ask(false);
    warn("");
  };
  const goBack = () => {
    if (s.busy) return;
    Keyboard.dismiss();
    if (discard) ask(false);
    else if (draft !== initial) ask(true);
    else back();
  };
  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      goBack();
      return true;
    });
    return () => sub.remove();
  });
  if (!draft || !initial)
    return (
      <>
        <Header title="Add password" back={back} />
        <ServicePicker
          select={(type, title) => {
            const next = newDraft(type, title);
            start(next);
            setDraft(next);
          }}
        />
      </>
    );
  const { title, type, fields } = draft;
  const custom = type === "Custom";
  const choice = custom ? undefined : serviceFor(title);
  const update = (changes: Partial<Pick<Entry, "title" | "fields">>) => {
    if (s.busy) return;
    warn("");
    ask(false);
    setDraft({ ...draft, ...changes });
  };
  const change = (index: number, patch: Partial<Field>) =>
    update({
      fields: fields.map((field, i) =>
        i === index ? { ...field, ...patch } : field,
      ),
    });
  const drop = (index: number) => {
    update({ fields: fields.filter((_, i) => i !== index) });
    menu(undefined);
    remove(undefined);
  };
  const groups = fieldGroups(type, initial.fields, initial.title);
  const visible = custom
    ? fields.map((_, i) => i)
    : [...groups.main, ...(more ? groups.extra : [])];
  const order = [
    "name",
    ...visible.flatMap((i) =>
      custom ? ["label:" + i, "value:" + i] : ["value:" + i],
    ),
  ];
  const first = !entry && initial.title && !custom ? order[1] : "name";
  function inputProps(key: string) {
    const next = order[order.indexOf(key) + 1];
    return {
      ref: (input: FieldInput | null) => {
        if (input) controls.current.set(key, input);
        else controls.current.delete(key);
      },
      autoFocus: key === first,
      returnKeyType: next ? ("next" as const) : ("done" as const),
      submitBehavior: next ? ("submit" as const) : ("blurAndSubmit" as const),
      onSubmitEditing: () => (next ? focus(next) : Keyboard.dismiss()),
    };
  }
  const invalid = (key: string, message: string) => {
    warn(message);
    focus(key);
  };
  const save = async () => {
    if (s.busy) return;
    if (!title.trim()) return invalid("name", "Enter a name.");
    const missing = fields.findIndex((f) => !f.label.trim());
    if (missing >= 0)
      return invalid("label:" + missing, "Name this field or remove it.");
    if (!fields.some((f) => f.value.trim()))
      return invalid("value:" + visible[0], "Enter at least one value.");
    Keyboard.dismiss();
    warn("");
    await s.save(draft);
  };

  const renderField = (i: number) => {
    const f = fields[i];
    const hidden = f.kind === "secret";
    return (
      <View
        key={i}
        onLayout={(e) => offsets.current.set(i, e.nativeEvent.layout.y)}
        style={{
          gap: 6,
          ...(custom
            ? { borderTopWidth: 1, borderColor: c.line, paddingTop: 12 }
            : {}),
        }}
      >
        {custom ? (
          <>
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                flexWrap: "wrap",
                gap: 4,
              }}
            >
              <T style={{ flex: 1 }} size={size(15)}>
                Field {i + 1}
              </T>
              <Btn
                kind="accent"
                disabled={s.busy}
                label={"Field " + (i + 1) + " type, " + kinds[f.kind]}
                text={kinds[f.kind]}
                icon={kindMenu === i ? ChevronUp : ChevronDown}
                onPress={() => {
                  menu(kindMenu === i ? undefined : i);
                  remove(undefined);
                }}
              />
              {fields.length > 1 && (
                <Btn
                  icon={Trash2}
                  disabled={s.busy}
                  label={"Remove field " + (i + 1)}
                  onPress={() => {
                    menu(undefined);
                    if (f.value) remove(i);
                    else drop(i);
                  }}
                />
              )}
            </View>
            {removal === i && (
              <>
                <T tone="warn">Remove this field and its value?</T>
                <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
                  <Btn
                    text="Keep"
                    label="Keep field"
                    onPress={() => remove(undefined)}
                  />
                  <Btn
                    text="Remove"
                    label="Confirm removal"
                    kind="danger"
                    onPress={() => drop(i)}
                  />
                </View>
              </>
            )}
            {kindMenu === i && (
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
                {hidden && !!f.value && (
                  <T tone="warn" size={14}>
                    Other types show this value and include it in search.
                  </T>
                )}
                {(Object.keys(kinds) as Field["kind"][]).map((kind) => (
                  <Btn
                    key={kind}
                    text={kinds[kind]}
                    label={kinds[kind]}
                    kind={kind === f.kind ? "solid" : "soft"}
                    onPress={() => {
                      change(i, { kind });
                      menu(undefined);
                    }}
                  />
                ))}
              </View>
            )}
            <T size={size(15)}>Field name</T>
            <Input
              {...inputProps("label:" + i)}
              style={fieldStyle}
              editable={!s.busy}
              accessibilityLabel={"Field " + (i + 1) + " name"}
              value={f.label}
              onChangeText={(label) => change(i, { label })}
            />
            <T size={size(15)}>{hidden ? "Hidden value" : "Value"}</T>
          </>
        ) : (
          <T size={size(15)}>{fieldTitle(draft, f.label)}</T>
        )}
        <Input
          {...inputProps("value:" + i)}
          {...(f.kind === "note"
            ? {
                submitBehavior: "newline" as const,
                returnKeyType: "default" as const,
                onSubmitEditing: undefined,
              }
            : {})}
          style={fieldStyle}
          editable={!s.busy}
          accessibilityLabel={
            custom ? "Field " + (i + 1) + " value" : fieldTitle(draft, f.label)
          }
          placeholder={custom ? undefined : fieldExample(f.label)}
          secureTextEntry={hidden}
          multiline={f.kind === "note"}
          importantForAutofill="no"
          textContentType="none"
          value={f.value}
          onChangeText={(value) => change(i, { value })}
        />
      </View>
    );
  };
  const saveLabel = service
    ? entry
      ? "Save changes"
      : "Save"
    : "Save demo entry";
  return (
    <>
      <Header
        title={
          entry
            ? "Edit entry"
            : custom
              ? "Custom entry"
              : choice
                ? choice.name
                : type === "Login"
                  ? "Add password"
                  : type === "Cards"
                    ? "Payment card"
                    : type
        }
        back={goBack}
      />
      <ScrollView
        ref={scroll}
        style={{ flex: 1 }}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ gap: 16, paddingTop: 10, paddingBottom: 28 }}
      >
        <T tone="muted" size={size(14)}>
          Saving to {current(s).name}
        </T>
        <View style={{ gap: 6 }}>
          <T size={size(15)}>Entry name</T>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
            {choice && <ServiceMark choice={choice} size={size(48)} />}
            <Input
              {...inputProps("name")}
              style={{ ...fieldStyle, flex: 1, minWidth: 0 }}
              editable={!s.busy}
              accessibilityLabel="Entry name"
              value={title}
              onChangeText={(title) => update({ title })}
              maxLength={50}
              placeholder={
                type === "Wi-Fi" ? "Home Wi-Fi" : "Website or account"
              }
            />
          </View>
        </View>
        {custom
          ? fields.map((_, i) => renderField(i))
          : groups.main.map(renderField)}
        {!custom && groups.extra.length > 0 && (
          <>
            <Btn
              kind="accent"
              label={more ? "Fewer details" : "More details"}
              text={more ? "Fewer details" : "More details"}
              icon={more ? ChevronUp : ChevronDown}
              onPress={() => expand(!more)}
              style={{ alignSelf: "flex-start" }}
            />
            {more && groups.extra.map(renderField)}
          </>
        )}
        {custom && (
          <Btn
            icon={Plus}
            text="Add field"
            label="Add field"
            disabled={s.busy}
            kind="soft"
            onPress={() => {
              menu(undefined);
              remove(undefined);
              update({
                fields: [...fields, { label: "", value: "", kind: "secret" }],
              });
              requestAnimationFrame(() => focus("label:" + fields.length));
            }}
          />
        )}
      </ScrollView>
      {!!error && (
        <T tone="warn" accessibilityLiveRegion="polite">
          {error}
        </T>
      )}
      {discard ? (
        <View style={{ gap: 6 }}>
          <T bold accessibilityLiveRegion="polite">
            Discard your changes?
          </T>
          <View style={{ flexDirection: "row", gap: 8 }}>
            <Btn
              text="Keep editing"
              label="Keep editing"
              kind="soft"
              grow
              onPress={() => ask(false)}
            />
            <Btn
              text="Discard"
              label="Discard"
              kind="danger"
              grow
              onPress={back}
            />
          </View>
        </View>
      ) : (
        <Btn
          label={saveLabel}
          style={{ minHeight: size(56) }}
          textSize={size(17)}
          text={s.busy ? "Saving…" : saveLabel}
          kind="solid"
          disabled={s.busy}
          onPress={save}
        />
      )}
    </>
  );
}

import React, { useState } from "react";
import {
  View,
  Pressable,
  SectionList,
  useWindowDimensions,
  Keyboard,
  TouchableOpacity,
} from "react-native";
import {
  Plus,
  Search,
  SlidersHorizontal,
  Copy,
  Eye,
  EyeOff,
  Star,
  ChevronDown,
  LockKeyhole,
  X,
} from "lucide-react-native";
import { useVault, current } from "./store";
import { copyTarget } from "./copy";
import { serviceFor, fieldTitle, detailGroups } from "./domain/services";
import { ServiceMark } from "./ServicePicker";
import {
  identifier,
  mainField,
  mask,
  matches,
  type Entry,
  type Field,
} from "./domain/model";
import { Btn, Header, Input, Scroll, T, useInk, useSimple } from "./ui";
function Mark({ entry }: { entry: Entry }) {
  const c = useInk();
  const choice = entry.type === "Custom" ? undefined : serviceFor(entry.title);
  if (choice) return <ServiceMark choice={choice} />;
  const letters = entry.title
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .split(/[ -]/)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();
  return (
    <View
      style={{
        alignItems: "center",
        justifyContent: "center",
        width: 42,
        height: 42,
        borderRadius: 21,
        backgroundColor: entry.pinned ? c.active : c.panel,
        borderWidth: 1,
        borderColor: c.line,
      }}
    >
      <T size={14} bold tone={entry.pinned ? "gold" : "text"}>
        {letters}
      </T>
    </View>
  );
}
function copyLabel(entry: Entry, field: Field) {
  const name = fieldTitle(entry, copyTarget(entry, field));
  const text =
    entry.type === "Custom" || /^(?:Wi-Fi|[A-Z]{2})/.test(name)
      ? name
      : name[0].toLowerCase() + name.slice(1);
  return "Copy " + text;
}

export function Vault({ typing }: { typing: boolean }) {
  const { width, fontScale } = useWindowDimensions();
  const narrow = width < 350 || width / fontScale < 310;
  const c = useInk(),
    s = useVault(),
    p = current(s);
  const [q, query] = useState(""),
    [type, filter] = useState("All"),
    [show, picker] = useState(false);
  const options = React.useMemo(
    () => ["All", "Favorites", ...new Set(p.items.map((e) => e.type))],
    [p.items],
  );
  const sections = React.useMemo(() => {
    const favorites: Entry[] = [],
      others: Entry[] = [];
    for (const e of p.items) {
      if (
        (type === "All" ||
          type === e.type ||
          (type === "Favorites" && e.pinned)) &&
        matches(e, q)
      )
        (e.pinned ? favorites : others).push(e);
    }
    return [
      { key: "Favorites", data: favorites },
      { key: "Other entries", data: others },
    ].filter((group) => group.data.length);
  }, [p.items, q, type]);
  const firstMatch = sections[0]?.data[0];
  function open(e: Entry) {
    Keyboard.dismiss();
    s.open("Detail", e.id);
  }
  const add = () => {
    Keyboard.dismiss();
    s.open("Editor");
  };
  return (
    <>
      <Header title="Passwords" />
      {!typing && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Change profile"
          onPress={() => s.open("Profiles")}
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 7,
            minHeight: 48,
          }}
        >
          <T tone="gold" bold size={16} style={{ flexShrink: 1 }}>
            {p.name}
          </T>
          <ChevronDown color={c.gold} size={16} />
        </Pressable>
      )}
      <SectionList
        sections={sections}
        keyExtractor={(entry) => entry.id}
        keyboardShouldPersistTaps="handled"
        stickySectionHeadersEnabled={false}
        initialNumToRender={12}
        windowSize={5}
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: 16, flexGrow: 1 }}
        ListEmptyComponent={
          <View
            style={{
              gap: 12,
              paddingVertical: 20,
              flex: 1,
              justifyContent: "center",
            }}
          >
            <T bold size={23}>
              {p.items.length ? "No results" : "No passwords yet"}
            </T>
            {!p.items.length && (
              <T tone="muted">Add a login or Wi-Fi password to this profile.</T>
            )}
            <Btn
              label={p.items.length ? "Clear search and filters" : "Add password"}
              kind={p.items.length ? "soft" : "solid"}
              icon={p.items.length ? undefined : Plus}
              text={
                p.items.length ? "Clear search and filters" : "Add password"
              }
              onPress={
                p.items.length
                  ? () => {
                      query("");
                      filter("All");
                    }
                  : add
              }
            />
          </View>
        }
        ListHeaderComponent={
          p.simple && firstMatch ? (
            <T tone="muted">Tap a name to see its password.</T>
          ) : undefined
        }
        renderSectionHeader={({ section }) =>
          p.simple ? null : (
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 7,
                paddingVertical: 9,
              }}
            >
              {section.key === "Favorites" && <Star color={c.gold} size={15} />}
              <T size={14} tone="muted">
                {section.key}
              </T>
            </View>
          )
        }
        renderItem={({ item: e }) => {
          const field = mainField(e);
          const target = copyLabel(e, field);
          const account = identifier(e);
          return (
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                borderBottomWidth: 1,
                borderColor: c.line,
              }}
            >
              <TouchableOpacity
                activeOpacity={0.7}
                accessibilityRole="button"
                accessibilityLabel={"Open " + e.title + ", " + account}
                onPress={() => open(e)}
                style={{
                  flex: 1,
                  minHeight: p.simple ? 84 : 68,
                  paddingVertical: 8,
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 11,
                }}
              >
                {!narrow && <Mark entry={e} />}
                <View style={{ flex: 1, gap: 3 }}>
                  <T bold size={p.simple ? 19 : 16}>
                    {e.title}
                  </T>
                  <T
                    size={14}
                    tone="muted"
                    numberOfLines={2}
                    ellipsizeMode="middle"
                  >
                    {account}
                  </T>
                </View>
              </TouchableOpacity>
              <Btn
                label={target + " for " + e.title + ", " + account}
                text={target}
                textSize={14}
                kind="accent"
                style={{ maxWidth: "46%", paddingHorizontal: 6 }}
                onPress={() => s.copy(e, field)}
              />
            </View>
          );
        }}
      />
      {!!p.items.length && (
        <>
          {show && (
            <View
              style={{
                flexDirection: "row",
                flexWrap: "wrap",
                gap: 6,
                paddingBottom: 8,
              }}
            >
              {options.map((k) => (
                <Btn
                  label={k}
                  key={k}
                  text={k}
                  kind={k === type ? "solid" : "soft"}
                  onPress={() => {
                    filter(k);
                    picker(false);
                  }}
                />
              ))}
            </View>
          )}
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 8,
              marginTop: 6,
            }}
          >
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                flex: 1,
                backgroundColor: c.panel,
                paddingLeft: 12,
                borderRadius: 15,
              }}
            >
              {!narrow && <Search color={c.muted} size={19} />}
              <Input
                accessibilityLabel="Search passwords"
                style={{ flex: 1, minWidth: 0 }}
                placeholder={type === "All" ? "Search" : type}
                value={q}
                onChangeText={query}
                onFocus={() => picker(false)}
                onSubmitEditing={() => {
                  if (firstMatch) open(firstMatch);
                }}
              />
              {firstMatch && (q || type !== "All") ? (
                <Btn
                  label="Clear search"
                  icon={X}
                  onPress={() => {
                    query("");
                    filter("All");
                  }}
                />
              ) : null}
            </View>
            {!p.simple && (
              <Btn
                label="Filter categories"
                icon={SlidersHorizontal}
                kind={type !== "All" || show ? "solid" : "soft"}
                onPress={() => {
                  Keyboard.dismiss();
                  picker(!show);
                }}
              />
            )}
            <Btn
              kind="solid"
              icon={narrow ? undefined : Plus}
              text="Add"
              label="Add password"
              onPress={add}
              style={{ paddingHorizontal: narrow ? 10 : 14 }}
            />
          </View>
        </>
      )}
    </>
  );
}
function Line({ field: f, entry }: { field: Field; entry: Entry }) {
  const { width, fontScale } = useWindowDimensions();
  const type = entry.type,
    target = fieldTitle(entry, copyTarget(entry, f));
  const [visible, reveal] = useState(false),
    c = useInk(),
    simple = useSimple(),
    copy = useVault((s) => s.copy);
  const secret = f.kind === "secret",
    stack = simple || width < 350 || width / fontScale < 310;
  return (
    <View
      style={{
        flexDirection: stack ? "column" : "row",
        alignItems: stack ? "stretch" : "center",
        borderBottomWidth: 1,
        borderColor: c.line,
        paddingVertical: 4,
      }}
    >
      <View
        style={{
          flex: stack ? undefined : 1,
          gap: 6,
          paddingVertical: 7,
        }}
      >
        <T tone="muted" size={14}>
          {target}
        </T>
        <T mono size={simple ? 18 : 15} style={{ flexShrink: 1 }}>
          {secret && !visible ? mask(f, type) : f.value}
        </T>
      </View>
      <View style={{ flexDirection: "row", alignItems: "center" }}>
        {secret && (
          <Btn
            grow={stack}
            label={(visible ? "Hide " : "Show ") + target}
            icon={stack ? (visible ? EyeOff : Eye) : undefined}
            text={visible ? "Hide" : "Show"}
            onPress={() => reveal(!visible)}
          />
        )}
        <Btn
          grow={stack}
          text="Copy"
          label={"Copy " + target}
          onPress={() => copy(entry, f)}
        />
      </View>
    </View>
  );
}
export function Detail({ entry: e }: { entry: Entry }) {
  const s = useVault(),
    c = useInk(),
    quick = mainField(e);
  return (
    <>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <Btn
          label="Back to passwords"
          text="Back"
          onPress={() => s.open("Vault")}
        />
        <View style={{ flexDirection: "row", alignItems: "center" }}>
          <Btn
            label="Edit entry"
            text="Edit"
            onPress={() => s.open("Editor", e.id)}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={e.pinned ? "Unpin" : "Pin"}
            style={{
              width: 48,
              height: 48,
              alignItems: "center",
              justifyContent: "center",
            }}
            onPress={() => s.pin(e.id)}
          >
            <Star color={c.gold} fill={e.pinned ? c.gold : "none"} size={22} />
          </Pressable>
        </View>
      </View>
      <Scroll>
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 12,
            marginVertical: 10,
          }}
        >
          <Mark entry={e} />
          <View style={{ flex: 1 }}>
            <T bold size={26}>
              {e.title}
            </T>
            <T tone="muted" size={14}>
              {current(s).name} · {e.type}
            </T>
          </View>
        </View>
        {detailGroups(e).map((group) => (
          <View key={group.title} style={{ gap: 4 }}>
            <T tone="gold" bold size={15}>
              {group.title}
            </T>
            {group.indices.map((i) => (
              <Line field={e.fields[i]} entry={e} key={i} />
            ))}
          </View>
        ))}
      </Scroll>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: 8,
          paddingVertical: 10,
        }}
      >
        <Btn
          grow
          label={copyLabel(e, quick) + " for " + e.title}
          icon={Copy}
          text={copyLabel(e, quick)}
          kind="solid"
          onPress={() => s.copy(e, quick)}
        />
        <Btn
          icon={LockKeyhole}
          label="Lock Void"
          kind="soft"
          onPress={s.lock}
        />
      </View>
    </>
  );
}

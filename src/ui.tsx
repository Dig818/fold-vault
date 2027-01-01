import React from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  TouchableOpacity,
  ScrollView,
  useWindowDimensions,
  type TextProps,
  type ViewStyle,
} from "react-native";
import {
  type LucideIcon,
  ArrowLeft,
  KeyRound,
  UsersRound,
  Settings2,
  LockKeyhole,
} from "lucide-react-native";
import { current, useVault } from "./store";
export const ActivityContext = React.createContext<() => void>(() => {});
const dark = {
  bg: "#1C1B19",
  panel: "#292825",
  line: "#413E38",
  text: "#F5F1E9",
  muted: "#BEB8AE",
  gold: "#DBBC8D",
  on: "#251D10",
  active: "#433828",
  good: "#9BDBB5",
  warn: "#FFAB91",
};
const light = {
  bg: "#F8F6F0",
  panel: "#EEEAE2",
  line: "#DBD6CB",
  text: "#24221E",
  muted: "#615D55",
  gold: "#805622",
  on: "#FFFCF5",
  active: "#E7D9C5",
  good: "#236643",
  warn: "#973523",
};
export const useInk = () => useVault((s) => (s.light ? light : dark));
export const useSimple = () => useVault((s) => current(s).simple);
// Grow form controls within the shell's 520 dp limit. Keep system text scaling.
export function useEntrySize() {
  const { width } = useWindowDimensions();
  const scale = Math.max(1, Math.min(width, 520) / 440);
  return (dp: number) => Math.round(dp * scale);
}
export function T({
  mono,
  bold,
  size = 16,
  tone = "text",
  style,
  ...props
}: TextProps & {
  mono?: boolean;
  bold?: boolean;
  size?: number;
  tone?: keyof typeof dark;
}) {
  const c = useInk(),
    simple = useSimple();
  const fontSize = simple ? Math.max(17, size + 2) : size;
  return (
    <Text
      {...props}
      style={[
        {
          fontFamily: mono ? "Plex" : bold ? "GeistBold" : "Geist",
          fontSize,
          lineHeight: Math.ceil(fontSize * (size > 20 ? 1.22 : 1.4)),
          includeFontPadding: false,
          color: c[tone],
          letterSpacing: size > 20 ? -0.75 : 0,
        },
        style,
      ]}
    />
  );
}
export function Btn({
  label,
  onPress,
  icon: Icon,
  iconSize = 20,
  text,
  textSize,
  kind = "plain",
  disabled = false,
  grow,
  style,
}: {
  label: string;
  onPress: () => void;
  icon?: LucideIcon;
  iconSize?: number;
  text?: string;
  textSize?: number;
  kind?: "plain" | "solid" | "soft" | "accent" | "danger";
  disabled?: boolean;
  grow?: boolean;
  style?: ViewStyle;
}) {
  const c = useInk(),
    tone =
      kind === "solid"
        ? "on"
        : kind === "accent"
          ? "gold"
          : kind === "danger"
            ? "warn"
            : "text";
  return (
    <TouchableOpacity
      activeOpacity={0.78}
      accessibilityLabel={label}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[
        {
          minHeight: kind === "solid" ? 56 : text ? 52 : 48,
          maxWidth: "100%",
          minWidth: 48,
          paddingHorizontal: text ? 14 : 0,
          paddingVertical: text ? 9 : 0,
          borderRadius: 17,
          borderWidth: kind === "soft" || kind === "danger" ? 1 : 0,
          borderColor: kind === "danger" ? c.warn : c.line,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          gap: 9,
          backgroundColor:
            kind === "solid"
              ? c.gold
              : kind === "soft"
                ? c.panel
                : "transparent",
          opacity: disabled ? 0.65 : 1,
        },
        grow && { flex: 1 },
        style,
      ]}
    >
      {Icon && <Icon color={c[tone]} size={iconSize} strokeWidth={1.8} />}
      {text && (
        <T
          bold
          size={textSize ?? (kind === "solid" ? 17 : 15)}
          tone={tone}
          style={{ flexShrink: 1, textAlign: "center" }}
        >
          {text}
        </T>
      )}
    </TouchableOpacity>
  );
}
export function Input(props: React.ComponentPropsWithRef<typeof TextInput>) {
  const activity = React.useContext(ActivityContext);
  const c = useInk(),
    simple = useSimple();
  return (
    <TextInput
      autoComplete="off"
      autoCorrect={false}
      autoCapitalize="none"
      underlineColorAndroid="transparent"
      selectionColor={c.gold}
      placeholderTextColor={c.muted}
      {...props}
      onChangeText={(value) => {
        activity();
        props.onChangeText?.(value);
      }}
      style={[
        {
          fontFamily: "Geist",
          paddingHorizontal: 12,
          fontSize: simple ? 18 : 16,
          minHeight: 54,
          borderRadius: 14,
          backgroundColor: c.panel,
          color: c.text,
        },
        props.style,
      ]}
    />
  );
}
export function Scroll({ children }: { children: React.ReactNode }) {
  return (
    <ScrollView
      style={{ flex: 1 }}
      contentContainerStyle={{ gap: 16, paddingTop: 10, paddingBottom: 28 }}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      {children}
    </ScrollView>
  );
}
export function Header({
  title,
  children,
  back,
}: {
  title: string;
  children?: React.ReactNode;
  back?: () => void;
}) {
  const lock = useVault((s) => s.lock);
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        minHeight: 64,
        gap: 2,
      }}
    >
      {back && <Btn icon={ArrowLeft} label="Go back" onPress={back} />}
      <T
        accessibilityRole="header"
        bold
        size={back ? 23 : 30}
        style={{ flex: 1 }}
      >
        {title}
      </T>
      {children}
      <Btn
        icon={LockKeyhole}
        kind="soft"
        label="Lock Void"
        style={{ borderRadius: 24 }}
        onPress={lock}
      />
    </View>
  );
}
export function Dock() {
  const c = useInk(),
    { page, open } = useVault();
  return (
    <View
      accessibilityRole="tablist"
      style={{
        flexDirection: "row",
        flexWrap: "wrap",
        alignItems: "center",
        padding: 5,
        borderRadius: 36,
        marginVertical: 9,
        gap: 2,
        backgroundColor: c.panel,
        borderWidth: 1,
        borderColor: c.line,
      }}
    >
      {(
        [
          ["Vault", KeyRound],
          ["Profiles", UsersRound],
          ["Settings", Settings2],
        ] as const
      ).map(([name, Icon]) => {
        const label = name === "Vault" ? "Passwords" : name;
        const selected = page === name,
          tone = selected ? "on" : "muted";
        return (
          <Pressable
            key={name}
            accessibilityRole="tab"
            accessibilityLabel={label}
            accessibilityState={{ selected }}
            onPress={() => open(name)}
            style={{
              flexGrow: 1,
              maxWidth: "100%",
              paddingHorizontal: 6,
              minHeight: 57,
              alignItems: "center",
              justifyContent: "center",
              gap: 2,
              paddingVertical: 5,
              borderRadius: 30,
              backgroundColor: selected ? c.gold : "transparent",
            }}
          >
            <Icon size={19} color={c[tone]} />
            <T
              bold
              tone={tone}
              size={12}
              style={{ textAlign: "center", maxWidth: "100%" }}
            >
              {label}
            </T>
          </Pressable>
        );
      })}
    </View>
  );
}

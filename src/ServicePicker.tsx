import React, { useState } from "react";
import {
  Keyboard,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from "react-native";
import Svg, { Path } from "react-native-svg";
import {
  Search,
  X,
  ChartNoAxesCombined,
  Wallet,
  Globe,
  Wifi,
  CreditCard,
  SlidersHorizontal,
  CodeXml,
  ChevronRight,
  type LucideIcon,
} from "lucide-react-native";
import { Btn, Input, Scroll, T, useEntrySize, useInk, useSimple } from "./ui";
import { services, serviceFor, type ServiceChoice } from "./domain/services";
import { serviceIcons } from "./serviceIcons";
import type { Template } from "./domain/model";

const options: [Template, string, LucideIcon][] = [
  ["Login", "Website or app", Globe],
  ["Custom", "Custom entry", SlidersHorizontal],
  ["Wi-Fi", "Wi-Fi", Wifi],
  ["Cards", "Payment card", CreditCard],
  ["Trading", "Trading account", ChartNoAxesCombined],
  ["Developer", "Developer account", CodeXml],
];

export function ServiceMark({
  choice,
  size = 42,
}: {
  choice: ServiceChoice;
  size?: number;
}) {
  const c = useInk();
  const icon = choice.icon;
  const ink = {
    google: "#4285F4",
    instagram: "#CB366E",
    facebook: "#1877F2",
    github: c.text,
    shares: "#487CC8",
    wallet: "#53A64A",
  }[icon];
  const glyph = Math.round(size * 0.56);
  return (
    <View
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        width: size,
        height: size,
        borderRadius: Math.round(size * 0.31),
        backgroundColor: icon === "github" ? c.panel : ink + "1A",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      {icon === "wallet" ? (
        <Wallet size={glyph} color={ink} />
      ) : icon === "shares" ? (
        <ChartNoAxesCombined size={glyph} color={ink} />
      ) : (
        <Svg width={glyph} height={glyph} viewBox="0 0 24 24">
          <Path d={serviceIcons[icon]} fill={ink} />
        </Svg>
      )}
    </View>
  );
}

export function ServicePicker({
  select,
}: {
  select: (type: Template, title: string) => void;
}) {
  const [query, search] = useState("");
  const c = useInk(),
    simple = useSimple();
  const { width, height, fontScale } = useWindowDimensions();
  const size = useEntrySize();
  const available = (Math.min(520, width) - 48) / fontScale;
  const columns =
    available < (simple ? 205 : 174)
      ? 1
      : available < (simple ? 337 : 280)
        ? 2
        : 3;
  const value = query.trim();
  const customFirst = columns < 3 || height < 700;
  const matches = services.filter((s) =>
    s.name.toLowerCase().includes(value.toLowerCase()),
  );
  const exact = serviceFor(value);
  const choose = (type: Template, title = value) => {
    Keyboard.dismiss();
    select(type, title);
  };
  const submit = () => {
    if (exact) choose(exact.type, exact.name);
    else if (value) choose("Login");
  };
  return (
    <Scroll>
      <View
        style={{
          backgroundColor: c.panel,
          borderRadius: 16,
          flexDirection: "row",
          alignItems: "center",
          paddingLeft: 16,
        }}
      >
        <Search size={20} color={c.muted} />
        <Input
          accessibilityLabel="Search services or enter a name"
          placeholder={
            available < 320 ? "Service name" : "Search or enter a name"
          }
          style={{
            flex: 1,
            minWidth: 0,
            minHeight: size(54),
            fontSize: size(simple ? 18 : 16),
          }}
          returnKeyType="go"
          onSubmitEditing={submit}
          maxLength={50}
          value={query}
          onChangeText={search}
        />
        {!!query && (
          <Btn label="Clear search" icon={X} onPress={() => search("")} />
        )}
      </View>
      {customFirst && (
        <Btn
          text="Custom entry"
          label="Custom entry"
          kind="soft"
          icon={SlidersHorizontal}
          onPress={() => choose("Custom")}
        />
      )}
      {matches.length > 0 && (
        <>
          <T tone="muted" size={size(15)} bold style={{ marginTop: 6 }}>
            {value ? "Services" : "Popular services"}
          </T>
          <View style={{ flexDirection: "row", flexWrap: "wrap", rowGap: 13 }}>
            {matches.map((s) => (
              <TouchableOpacity
                key={s.name}
                activeOpacity={0.64}
                accessibilityRole="button"
                accessibilityLabel={s.name}
                onPress={() => choose(s.type, s.name)}
                style={{
                  alignItems: "center",
                  gap: 7,
                  paddingVertical: 4,
                  paddingHorizontal: 3,
                  width:
                    columns === 3 ? "33.33%" : columns === 2 ? "50%" : "100%",
                }}
              >
                <ServiceMark choice={s} size={size(52)} />
                <T size={size(14)} style={{ textAlign: "center" }}>
                  {s.name}
                </T>
              </TouchableOpacity>
            ))}
          </View>
        </>
      )}
      {value && !exact && (
        <Btn
          text={"Use “" + value + "”"}
          label={"Use " + value}
          kind="soft"
          icon={Globe}
          onPress={submit}
        />
      )}
      <View>
        {!value && (
          <T
            tone="muted"
            size={size(15)}
            bold
            style={{ marginTop: 8, marginBottom: 6 }}
          >
            Other options
          </T>
        )}
        {options
          .filter(
            ([type]) =>
              !(value && type === "Login") &&
              !(customFirst && type === "Custom"),
          )
          .map(([type, label, Icon]) => (
            <TouchableOpacity
              key={type}
              activeOpacity={0.64}
              accessibilityRole="button"
              accessibilityLabel={label}
              onPress={() => choose(type)}
              style={{
                flexDirection: "row",
                minHeight: size(58),
                paddingVertical: 10,
                borderBottomColor: c.line,
                borderBottomWidth: 1,
                alignItems: "center",
                gap: 14,
              }}
            >
              <Icon size={size(21)} color={c.gold} strokeWidth={1.8} />
              <T size={size(16)} style={{ flex: 1 }}>
                {label}
              </T>
              <ChevronRight size={18} color={c.muted} />
            </TouchableOpacity>
          ))}
      </View>
    </Scroll>
  );
}

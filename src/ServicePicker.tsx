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
  Landmark,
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
    broker: c.gold,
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
      {icon === "broker" ? (
        <Landmark size={glyph} color={ink} />
      ) : icon === "wallet" ? (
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
  const { width, fontScale } = useWindowDimensions();
  const size = useEntrySize();
  const available = (Math.min(520, width) - 48) / fontScale;
  const columns =
    available < (simple ? 202 : 174)
      ? 1
      : available < (simple ? 334 : 267)
        ? 2
        : available < (simple ? 420 : 338)
          ? 3
          : 4;
  const value = query.trim();
  const matches = services.filter((s) =>
    s.name.toLowerCase().includes(value.toLowerCase()),
  );
  const exact = serviceFor(value);
  const choose = (type: Template, title = value) => {
    Keyboard.dismiss();
    select(type, title);
  };
  const submit = () => {
    if (exact)
      choose(
        exact.type,
        exact.name.toLowerCase() === value.toLowerCase() ? exact.name : value,
      );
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
      <View
        style={{ flexDirection: available < 250 ? "column" : "row", gap: 8 }}
      >
        <Btn
          label={value ? "Use " + value : "Website or app"}
          text={value ? "Use “" + value + "”" : "Website or app"}
          icon={available >= 400 ? Globe : undefined}
          kind="soft"
          style={{
            flexGrow: 1,
            flexBasis: available < 250 ? "auto" : 0,
            paddingHorizontal: 6,
          }}
          onPress={() => (value ? submit() : choose("Login"))}
        />
        <Btn
          label="Custom entry"
          text="Custom entry"
          icon={available >= 400 ? SlidersHorizontal : undefined}
          kind="soft"
          style={{
            flexGrow: 1,
            flexBasis: available < 250 ? "auto" : 0,
            paddingHorizontal: 6,
          }}
          onPress={() => choose("Custom")}
        />
      </View>
      {matches.length > 0 && (
        <>
          <T tone="muted" size={size(15)} bold style={{ marginTop: 6 }}>
            {value ? "Services" : "Popular services"}
          </T>
          <View style={{ flexDirection: "row", flexWrap: "wrap", rowGap: 8 }}>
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
                    columns === 4
                      ? "25%"
                      : columns === 3
                        ? "33.33%"
                        : columns === 2
                          ? "50%"
                          : "100%",
                }}
              >
                <ServiceMark choice={s} size={size(48)} />
                <T size={size(14)} style={{ textAlign: "center" }}>
                  {s.name}
                </T>
              </TouchableOpacity>
            ))}
          </View>
        </>
      )}
      <View>
        {
          <T
            tone="muted"
            size={size(15)}
            bold
            style={{ marginTop: 8, marginBottom: 6 }}
          >
            Other options
          </T>
        }
        {options.map(([type, label, Icon]) => (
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

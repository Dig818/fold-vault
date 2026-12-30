import React, { useState } from "react";
import { View, ScrollView } from "react-native";
import Svg, { Path, Defs, LinearGradient, Stop, Rect } from "react-native-svg";
import {
  ArrowRight,
  Fingerprint,
  Eye,
  EyeOff,
  ChevronDown,
} from "lucide-react-native";
import { Btn, T, Input, useInk } from "./ui";
import { useVault, current } from "./demo/store";
// Fixed contour paths are shared between mounts.
function contour(r: number) {
  let d = "";
  for (let i = 0; i < 160; i++) {
    const a = (i * Math.PI) / 80;
    const f =
      Math.sin(3 * a + 0.047 * r) +
      0.52 * Math.cos(5 * a - 0.028 * r) +
      0.29 * Math.sin(a * 7 + 0.026 * r) +
      0.13 * Math.cos(11 * a + 0.033 * r);
    const R = r + f * (6 + Math.min(23, (r - 61) / 5.7) * 0.28);
    const x = 185 + 1.12 * R * Math.cos(a) + 0.33 * R * Math.sin(a);
    const y =
      155 + 0.91 * R * Math.sin(a) + 12 * Math.sin(0.028 * x + 0.011 * r);
    d += (i ? "L" : "M") + x.toFixed(1) + " " + y.toFixed(1);
  }
  return d + "Z";
}
const paths = Array.from({ length: 34 }, (_, i) => contour(61 + i * 5.7));
function Engraving() {
  const c = useInk();
  return (
    <View
      style={{
        flexGrow: 1,
        minHeight: 158,
        maxHeight: 370,
        marginHorizontal: -19,
        overflow: "hidden",
      }}
    >
      <Svg
        width="100%"
        height="100%"
        viewBox="0 0 370 310"
        preserveAspectRatio="xMidYMid slice"
        style={{ position: "absolute" }}
      >
        {paths.map((d, i) => (
          <Path
            key={i}
            d={d}
            stroke={c.gold}
            strokeWidth={i % 6 === 0 ? 1.15 : 0.7}
            opacity={0.41 - i * 0.012}
            fill="none"
          />
        ))}
        <Defs>
          <LinearGradient id="shade" x1="0%" y1="0%" x2="0%" y2="100%">
            <Stop offset="0%" stopColor={c.bg} />
            <Stop offset="22%" stopColor={c.bg} stopOpacity={0} />
            <Stop offset="78%" stopColor={c.bg} stopOpacity={0} />
            <Stop offset="100%" stopColor={c.bg} />
          </LinearGradient>
        </Defs>
        <Rect x={-200} y={0} width={800} height={310} fill="url(#shade)" />
        <Path
          fill={c.gold}
          transform="translate(147 117) scale(.8)"
          d="M48 4 86 26 72 34 48 20 24 34 10 26ZM9 30 22 38V62L43 74V90L9 70ZM87 30 74 38V62L53 74V90L87 70ZM48 25 69.5 37.5V60L54 69 52 53a8.5 8.5 0 1 0-8 0l-2 16L26.5 60V37.5Z"
        />
      </Svg>
    </View>
  );
}
export function Unlock() {
  const c = useInk(),
    s = useVault(),
    p = current(s),
    [show, setShow] = useState(false);
  return (
    <ScrollView
      contentContainerStyle={{
        flexGrow: 1,
        justifyContent: "space-evenly",
        gap: 10,
        paddingBottom: 12,
      }}
      showsVerticalScrollIndicator={false}
    >
      <Btn
        label="Choose profile"
        text={p.name}
        icon={ChevronDown}
        kind="soft"
        style={{ alignSelf: "center", borderRadius: 28, paddingHorizontal: 18 }}
        onPress={() => s.open("Profiles")}
      />
      <Engraving />
      <T accessibilityRole="header" size={34} bold>
        {p.simple ? "Your passwords" : "Vault locked"}
      </T>
      <T tone="muted">
        {p.simple
          ? "Tap Unlock to see your example passwords."
          : "Try Fold with a sample password."}
      </T>
      <T style={{ marginTop: 12 }}>Master password</T>
      <View
        className="flex-row items-center"
        style={{ backgroundColor: c.panel, borderRadius: 15 }}
      >
        <Input
          accessibilityLabel="Sample master password"
          value="HimalDemo!42"
          editable={false}
          secureTextEntry={!show}
          style={{ flex: 1, fontFamily: "Plex" }}
        />
        <Btn
          label={show ? "Hide password" : "Show password"}
          icon={show ? EyeOff : Eye}
          onPress={() => setShow(!show)}
        />
      </View>
      <Btn
        label="Unlock vault"
        text={p.simple ? "Unlock" : "Unlock vault"}
        kind="solid"
        icon={ArrowRight}
        onPress={s.unlock}
      />
      <Btn
        label="Simulate fingerprint unlock"
        text="Try fingerprint"
        icon={Fingerprint}
        kind="accent"
        onPress={s.unlock}
      />
    </ScrollView>
  );
}

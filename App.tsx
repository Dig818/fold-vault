import "./global.css";
import React, { useEffect, useState } from "react";
import {
  View,
  KeyboardAvoidingView,
  AppState,
  Platform,
  StatusBar,
  useWindowDimensions,
} from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { useFonts } from "expo-font";
import { Geist_400Regular } from "@expo-google-fonts/geist/400Regular";
import { Geist_600SemiBold } from "@expo-google-fonts/geist/600SemiBold";
import { IBMPlexMono_500Medium } from "@expo-google-fonts/ibm-plex-mono/500Medium";
import { X } from "lucide-react-native";
import { Unlock } from "./src/Unlock";
import { Detail, Vault } from "./src/Vault";
import { Editor } from "./src/Editor";
import { Profiles, Settings, Recovery, Generator } from "./src/Family";
import { useInk, T, Btn, Dock } from "./src/ui";
import { useVault, current } from "./src/demo/store";
function Notice({ label, end }: { label: string; end: number }) {
  const [now, set] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => {
      if (Date.now() >= end) useVault.setState({ notice: undefined });
      else set(Date.now());
    }, 300);
    return () => clearInterval(timer);
  }, [end]);
  return (
    <View className="flex-row items-center">
      <T
        size={13}
        tone="good"
        accessibilityLiveRegion="polite"
        style={{ flex: 1 }}
      >
        {label} · Simulated copy · {Math.max(0, Math.ceil((end - now) / 1000))}s
      </T>
      <Btn
        icon={X}
        label="Dismiss"
        onPress={() => useVault.setState({ notice: undefined })}
      />
    </View>
  );
}
function Screen() {
  const s = useVault(),
    item = current(s).items.find((e) => e.id === s.entry);
  if (s.page === "Profiles") return <Profiles />;
  if (s.locked) return <Unlock />;
  switch (s.page) {
    case "Settings":
      return <Settings />;
    case "Recovery":
      return <Recovery />;
    case "Generator":
      return <Generator />;
    case "Editor":
      return <Editor entry={item} />;
    case "Detail":
      if (item) return <Detail entry={item} />;
  }
  return <Vault />;
}
export default function App() {
  const [loaded, error] = useFonts({
    Geist: Geist_400Regular,
    GeistBold: Geist_600SemiBold,
    Plex: IBMPlexMono_500Medium,
  });
  const c = useInk(),
    s = useVault(),
    { width } = useWindowDimensions();
  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => {
      if (state !== "active") useVault.getState().lock();
    });
    return () => subscription.remove();
  }, []);
  if (!loaded && !error) return null;
  return (
    <SafeAreaProvider>
      <SafeAreaView
        style={{
          flex: 1,
          backgroundColor:
            width > 560 ? (s.light ? "#302e2b" : "#dedbd3") : c.bg,
          alignItems: "center",
        }}
      >
        <StatusBar barStyle={s.light ? "dark-content" : "light-content"} />
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={{
            width: "100%",
            maxWidth: 440,
            flex: 1,
            maxHeight: 920,
            marginVertical: width > 560 ? 18 : 0,
            backgroundColor: c.bg,
            borderRadius: width > 560 ? 30 : 0,
            paddingHorizontal: width < 350 ? 12 : 19,
            paddingVertical: 6,
          }}
        >
          <T
            tone="muted"
            size={12}
            style={{ textAlign: "center", paddingVertical: 4 }}
          >
            Fold preview · Use fake details only
          </T>
          <Screen key={s.active + s.page + (s.entry || "")} />
          {s.notice && <Notice key={s.notice.end} {...s.notice} />}
          {!s.locked && ["Vault", "Profiles", "Settings"].includes(s.page) && (
            <Dock />
          )}
        </KeyboardAvoidingView>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

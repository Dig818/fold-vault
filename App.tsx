import { service, testing } from "./src/platform";
import React, { useEffect, useState } from "react";
import {
  AccessibilityInfo,
  Platform,
  View,
  KeyboardAvoidingView,
  AppState,
  Keyboard,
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
import { useInk, T, Btn, Dock, ActivityContext } from "./src/ui";
import { useVault, current } from "./src/store";
import type { CopyNotice } from "./src/copy";
const copyMessages = {
  copied: "Copied.",
  failed: "Couldn’t copy. Try again.",
  unsupported: "Copy isn’t available in this build.",
  demo: "Simulated copy",
};
function Notice({ notice }: { notice: CopyNotice }) {
  const { result, end } = notice;
  const label = copyMessages[result];
  const demo = result === "demo";
  const [now, set] = useState(Date.now);
  useEffect(() => {
    if (Platform.OS === "ios" && useVault.getState().notice === notice)
      AccessibilityInfo.announceForAccessibility(label);
    const timer = setTimeout(
      () => {
        if (useVault.getState().notice === notice)
          useVault.setState({ notice: undefined });
      },
      Math.max(0, end - Date.now()),
    );
    const tick = demo ? setInterval(() => set(Date.now()), 500) : undefined;
    return () => {
      clearTimeout(timer);
      clearInterval(tick);
    };
  }, [notice, demo, end, label]);
  return (
    <View style={{ flexDirection: "row", alignItems: "center" }}>
      <T
        size={13}
        tone={result === "failed" || result === "unsupported" ? "warn" : "good"}
        accessibilityLiveRegion="polite"
        style={{ flex: 1 }}
      >
        {label}
        {demo ? " · " + Math.max(0, Math.ceil((end - now) / 1000)) + "s" : ""}
      </T>
      <Btn
        icon={X}
        label="Dismiss"
        onPress={() => useVault.setState({ notice: undefined })}
      />
    </View>
  );
}
function Screen({ typing }: { typing: boolean }) {
  const s = useVault(),
    item = current(s).items.find((e) => e.id === s.entry);
  if (!s.ready)
    return (
      <View style={{ flex: 1, justifyContent: "center" }}>
        <T>Opening Void…</T>
        {!s.busy && <Btn text="Retry" label="Retry" onPress={s.initialize} />}
      </View>
    );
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
  return <Vault typing={typing} />;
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
  const [typing, setTyping] = useState(Keyboard.isVisible());
  useEffect(() => {
    const show = Keyboard.addListener("keyboardDidShow", () => setTyping(true));
    const hide = Keyboard.addListener("keyboardDidHide", () =>
      setTyping(false),
    );
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  const idleTimer = React.useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined,
  );
  const touch = React.useCallback(() => {
    clearTimeout(idleTimer.current);
    if (service && !useVault.getState().locked)
      idleTimer.current = setTimeout(() => {
        useVault.getState().lock();
        useVault.setState({
          message: "Locked after inactivity. Unlock to continue.",
        });
      }, s.idle * 1000);
  }, [s.idle]);
  useEffect(() => {
    touch();
    return () => clearTimeout(idleTimer.current);
  }, [touch, s.locked]);
  useEffect(() => {
    void useVault.getState().initialize();
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") void useVault.getState().refreshBiometrics();
      if (
        state === "background" ||
        (state === "inactive" && !useVault.getState().busy)
      )
        useVault.getState().lock();
    });
    return () => subscription.remove();
  }, []);
  if (!loaded && !error) return null;
  return (
    <SafeAreaProvider>
      <SafeAreaView
        onTouchStart={touch}
        onTouchEnd={touch}
        style={{
          flex: 1,
          backgroundColor:
            width > 560 ? (s.light ? "#302e2b" : "#dedbd3") : c.bg,
          alignItems: "center",
        }}
      >
        <StatusBar barStyle={s.light ? "dark-content" : "light-content"} />
        <KeyboardAvoidingView
          behavior="padding"
          style={{
            width: "100%",
            maxWidth: 520,
            flex: 1,
            marginVertical: width > 560 ? 18 : 0,
            backgroundColor: c.bg,
            borderRadius: width > 560 ? 30 : 0,
            paddingHorizontal: width < 350 ? 14 : width >= 400 ? 24 : 20,
            paddingVertical: 6,
          }}
        >
          <T
            tone="muted"
            size={12}
            style={{ textAlign: "center", paddingVertical: 4 }}
          >
            {service
              ? testing
                ? "Expo Go · Test data only · No SQLCipher"
                : "Local alpha · Test data only"
              : "Void demo · Fictional data only"}
          </T>
          {!!s.message && (
            <T accessibilityLiveRegion="polite" tone="warn">
              {s.message}
            </T>
          )}
          <ActivityContext.Provider value={touch}>
            <Screen
              typing={typing}
              key={s.active + s.page + (s.entry || "") + ":" + s.revision}
            />
          </ActivityContext.Provider>
          {s.notice && <Notice key={s.notice.end} notice={s.notice} />}
          {!typing &&
            !s.locked &&
            ["Vault", "Profiles", "Settings"].includes(s.page) && <Dock />}
        </KeyboardAvoidingView>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

import { service, testing } from "./platform";
import React, { useEffect, useState } from "react";
import { View, ScrollView, Keyboard, useWindowDimensions } from "react-native";
import Svg, { Path, Defs, LinearGradient, Stop, Rect } from "react-native-svg";
import {
  ArrowRight,
  Fingerprint,
  Eye,
  EyeOff,
  ChevronDown,
  ArrowLeft,
  Trash2,
  UserPlus,
} from "lucide-react-native";
import { Btn, T, Input, useInk } from "./ui";
import { useVault, current } from "./store";

// Keep the prototype's sizing through 440 dp. Above that the app shell
// provides more room, up to its 520 dp limit. Android still scales text.
function useEntrySize() {
  const { width } = useWindowDimensions();
  const scale = Math.max(1, Math.min(width, 520) / 440);
  return (dp: number) => Math.round(dp * scale);
}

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
const Engraving = React.memo(function Engraving({
  compact,
}: {
  compact: boolean;
}) {
  const c = useInk();
  const size = useEntrySize();
  return (
    <View
      style={{
        flexGrow: 1,
        minHeight: compact ? 72 : 158,
        maxHeight: size(370),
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
});
// Use the prototype's borderless pill and action sizes only on the entry form.
function AccessButton(props: React.ComponentProps<typeof Btn>) {
  const primary = props.kind === "solid";
  const size = useEntrySize();
  return (
    <Btn
      {...props}
      textSize={size(primary ? 16 : 14)}
      iconSize={size(20)}
      style={{
        minHeight: size(primary ? 56 : 48),
        borderWidth: 0,
        borderRadius: size(15),
        paddingHorizontal: size(10),
        gap: size(7),
        ...props.style,
      }}
    />
  );
}
function AccessHelp({ back }: { back: () => void }) {
  const s = useVault(),
    p = current(s);
  const [deleting, setDeleting] = useState(false);
  const [confirmation, setConfirmation] = useState("");
  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{ gap: 16, paddingVertical: 14 }}
    >
      <Btn
        label="Back to unlock"
        text="Back"
        icon={ArrowLeft}
        style={{ alignSelf: "flex-start" }}
        disabled={s.busy}
        onPress={back}
      />
      <T bold size={28} accessibilityRole="header">
        {deleting ? "Delete test vault?" : "Forgot your password?"}
      </T>
      {testing && deleting ? (
        <>
          <T>
            This permanently deletes the Expo Go vault for “{p.name}”, including
            every entry and its biometric access. Other profiles stay on this
            phone.
          </T>
          <T tone="warn">There’s no backup. You can’t undo this.</T>
          <T>Type the profile name exactly to confirm</T>
          <Input
            accessibilityLabel="Confirm profile name"
            value={confirmation}
            onChangeText={setConfirmation}
            editable={!s.busy}
            maxLength={28}
          />
          <Btn
            kind="danger"
            icon={Trash2}
            label="Delete permanently"
            text={s.busy ? "Deleting…" : "Delete permanently"}
            disabled={s.busy || confirmation !== p.name}
            onPress={() => void s.deleteTestVault(p.id, confirmation)}
          />
          <Btn
            kind="soft"
            label="Cancel"
            text="Cancel"
            disabled={s.busy}
            onPress={back}
          />
        </>
      ) : (
        <>
          <T>
            Fold can’t reset the master password for “{p.name}”. If you already
            turned on biometric unlock, try it on the lock screen.
          </T>
          <T tone="muted">
            You can start a separate vault with a different name. Your existing
            entries stay locked.
          </T>
          <Btn
            icon={UserPlus}
            text="Create a new vault"
            label="Create a new vault"
            kind="solid"
            onPress={s.startSetup}
          />
          {testing && (
            <Btn
              icon={Trash2}
              text="Delete this test vault"
              label="Delete this test vault"
              kind="danger"
              onPress={() => setDeleting(true)}
            />
          )}
        </>
      )}
    </ScrollView>
  );
}
export function Unlock() {
  const size = useEntrySize();
  const demo = !service,
    c = useInk(),
    { height, fontScale } = useWindowDimensions();
  const minimum = service?.minimumLength ?? 15;
  const [keyboard, setKeyboard] = useState(Keyboard.isVisible());
  const passwordInput = React.useRef<React.ComponentRef<typeof Input>>(null);
  const repeatInput = React.useRef<React.ComponentRef<typeof Input>>(null);
  useEffect(() => {
    const show = Keyboard.addListener("keyboardDidShow", () =>
      setKeyboard(true),
    );
    const hide = Keyboard.addListener("keyboardDidHide", () =>
      setKeyboard(false),
    );
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  const [help, setHelp] = useState(false);
  const [hint, setHint] = useState(false);
  const [focused, setFocus] = useState(false);
  const s = useVault(),
    p = current(s),
    creating = !!s.setup || !s.profiles.length;
  const [name, setName] = useState(s.setup?.name ?? "Personal");
  const [password, setPassword] = useState(""),
    [repeat, confirm] = useState("");
  const [show, reveal] = useState(false),
    [error, warn] = useState(""),
    [now, tick] = useState(Date.now);
  const h = s.headers.find((x) => x.id === p.id);
  const delay = creating
    ? 0
    : Math.max(0, Math.ceil(((h?.until ?? 0) - now) / 1000));
  useEffect(() => {
    if (!h?.until || h.until <= Date.now()) return;
    const until = h.until;
    tick(Date.now());
    const timer = setInterval(() => {
      tick(Date.now());
      if (Date.now() >= until) clearInterval(timer);
    }, 500);
    return () => clearInterval(timer);
  }, [h?.until]);
  function submit(bio = false) {
    if (s.busy || delay) return;
    Keyboard.dismiss();
    if (demo) return s.unlock();
    if (!bio) {
      if (creating && !name.trim()) return warn("Choose a profile name.");
      if (
        !password ||
        (creating &&
          (Array.from(password).length < minimum || !password.trim()))
      )
        return warn(
          creating
            ? "Use at least " + minimum + " characters."
            : "Enter the master password.",
        );
      if (creating && password !== repeat)
        return warn("The two passwords do not match.");
    }
    warn("");
    confirm("");
    setPassword("");
    reveal(false);
    void s.enter(
      bio ? null : password,
      creating ? name : undefined,
      s.setup?.simple,
    );
  }
  if (help && !demo) return <AccessHelp back={s.lock} />;
  const unlock = !creating && !s.enrolling;
  const bioReady = demo || (h?.biometric && !s.biometricIssue);
  const action = creating
    ? "Create vault"
    : s.enrolling
      ? "Confirm and enable"
      : "Log in";
  const blocked = s.busy || delay > 0;
  const compact = height < 700 || fontScale > 1.2;
  const fieldStyle = {
    paddingHorizontal: size(14),
    fontSize: size(p.simple ? 18 : 16),
    minHeight: size(54),
    borderRadius: size(14),
  };
  const fieldGap = keyboard || compact ? 4 : size(12);
  const inset =
    keyboard || creating ? 0 : Math.max(0, (height - size(1000)) / 2);
  return (
    <>
      <ScrollView
        style={{ flex: 1 }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={{
          flexGrow: 1,
          justifyContent: keyboard
            ? "flex-start"
            : creating
              ? "center"
              : "space-evenly",
          gap: keyboard ? 8 : compact ? 9 : size(10),
          paddingTop: keyboard ? 8 : inset,
          paddingBottom: inset + 12,
        }}
      >
        {unlock && !keyboard && (
          <AccessButton
            label="Choose profile"
            text={p.name}
            icon={ChevronDown}
            kind="soft"
            disabled={s.busy}
            style={{
              alignSelf: "center",
              borderRadius: size(28),
              maxWidth: "100%",
              paddingHorizontal: size(18),
            }}
            onPress={() => s.open("Profiles")}
          />
        )}
        {!keyboard && height >= (creating ? 640 : 560) && fontScale <= 1.4 && (
          <Engraving compact={creating || compact} />
        )}
        {!keyboard && (
          <>
            <T accessibilityRole="header" size={size(34)} bold>
              {creating
                ? "Create your vault"
                : s.enrolling
                  ? "Confirm it’s you"
                  : p.simple
                    ? "Your passwords"
                    : "Vault locked"}
            </T>
            <T tone="muted" size={size(15)}>
              {creating
                ? "Use a nickname and a test password you’ll remember. There’s no password reset."
                : s.enrolling
                  ? "Enter your master password to enable biometrics for " +
                    p.name +
                    "."
                  : demo
                    ? "Try Fold with a sample password."
                    : "Enter your password to open your vault."}
            </T>
          </>
        )}
        {creating && (
          <>
            <T size={size(15)} style={{ marginTop: keyboard ? 0 : fieldGap }}>
              Profile name
            </T>
            <Input
              style={fieldStyle}
              value={name}
              onChangeText={setName}
              maxLength={28}
              accessibilityLabel="Profile name"
              returnKeyType="next"
              submitBehavior="submit"
              onSubmitEditing={() => passwordInput.current?.focus()}
              editable={!s.busy}
            />
          </>
        )}
        <T
          size={size(15)}
          style={{ marginTop: creating ? fieldGap : keyboard ? 0 : size(12) }}
        >
          {creating
            ? "Master password · " + minimum + "+ characters"
            : "Master password"}
        </T>
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            borderWidth: 1,
            borderColor: focused ? c.gold : "transparent",
            backgroundColor: c.panel,
            borderRadius: size(15),
          }}
        >
          <Input
            ref={passwordInput}
            style={{
              flex: 1,
              minWidth: 0,
              minHeight: fieldStyle.minHeight - 2,
              fontSize: fieldStyle.fontSize,
              paddingHorizontal: size(12),
              fontFamily: "Plex",
              backgroundColor: "transparent",
            }}
            importantForAutofill="no"
            textContentType="none"
            accessibilityLabel={
              demo ? "Sample master password" : "Master password"
            }
            value={demo ? "HimalDemo!42" : password}
            onChangeText={(value) => {
              setPassword(value);
              warn("");
            }}
            onFocus={() => setFocus(true)}
            onBlur={() => setFocus(false)}
            secureTextEntry={!show}
            editable={!demo && !blocked}
            returnKeyType={creating ? "next" : "go"}
            submitBehavior="submit"
            onSubmitEditing={() => {
              if (creating) repeatInput.current?.focus();
              else submit();
            }}
          />
          <Btn
            label={show ? "Hide password" : "Show password"}
            icon={show ? EyeOff : Eye}
            iconSize={size(20)}
            style={{ minWidth: size(48), minHeight: size(48) }}
            onPress={() => reveal(!show)}
          />
        </View>
        {creating && (
          <>
            <T size={size(15)} style={{ marginTop: fieldGap }}>
              Repeat master password
            </T>
            <Input
              style={fieldStyle}
              importantForAutofill="no"
              textContentType="none"
              ref={repeatInput}
              accessibilityLabel="Repeat master password"
              value={repeat}
              onChangeText={(value) => {
                confirm(value);
                warn("");
              }}
              secureTextEntry
              editable={!s.busy}
              onSubmitEditing={() => submit()}
            />
          </>
        )}
        <View style={{ gap: 8, marginTop: creating ? fieldGap : 0 }}>
          {!!error && (
            <T tone="warn" accessibilityLiveRegion="polite">
              {error}
            </T>
          )}
          <AccessButton
            kind="solid"
            text={
              delay
                ? "Try again in " + delay + "s"
                : s.busy
                  ? creating
                    ? "Creating vault…"
                    : "Unlocking…"
                  : action
            }
            label={action}
            icon={ArrowRight}
            disabled={blocked}
            onPress={() => submit()}
          />
        </View>
        {unlock && (
          <>
            <AccessButton
              kind="accent"
              icon={Fingerprint}
              disabled={blocked}
              label={
                demo
                  ? "Simulate fingerprint unlock"
                  : bioReady
                    ? "Unlock with biometrics"
                    : "Biometric unlock options"
              }
              text={
                demo
                  ? "Try fingerprint"
                  : bioReady
                    ? "Unlock with biometrics"
                    : "Biometric options"
              }
              onPress={() => {
                if (bioReady) return submit(true);
                Keyboard.dismiss();
                reveal(false);
                setHint(!hint);
                void s.refreshBiometrics();
              }}
            />
            {hint && !bioReady && (
              <T tone="muted" accessibilityLiveRegion="polite">
                {s.biometricIssue ||
                  "Unlock with your password first. In Settings, choose Set up biometrics for this profile."}
              </T>
            )}
            {!demo && (
              <AccessButton
                kind="plain"
                label="Forgot master password?"
                text="Forgot master password?"
                disabled={s.busy}
                onPress={() => {
                  Keyboard.dismiss();
                  setPassword("");
                  reveal(false);
                  setHelp(true);
                }}
              />
            )}
          </>
        )}
        {(s.setup || s.enrolling) && (
          <AccessButton
            label="Cancel"
            text="Cancel"
            disabled={s.busy}
            onPress={s.lock}
          />
        )}
      </ScrollView>
    </>
  );
}

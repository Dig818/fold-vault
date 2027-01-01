import { service } from "./platform";
import React, { useState } from "react";
import { View } from "react-native";
import {
  ArrowLeft,
  Check,
  Cloud,
  KeyRound,
  Fingerprint,
  Plus,
  UserRound,
  Copy,
} from "lucide-react-native";
import { current, useVault } from "./store";
import { Btn, T, Scroll, Input, Header } from "./ui";
export function Profiles() {
  const s = useVault(),
    [adding, form] = useState(false),
    [name, setName] = useState(""),
    [simple, setSimple] = useState(true),
    [error, warn] = useState("");
  return (
    <>
      {s.locked ? (
        <View style={{ flexDirection: "row", alignItems: "center" }}>
          <Btn label="Back" icon={ArrowLeft} onPress={s.lock} />
          <T bold size={27}>
            Choose profile
          </T>
        </View>
      ) : (
        <Header title="Profiles" />
      )}
      <Scroll>
        <T tone="muted">
          Choose whose passwords to open. Switching profiles closes the current
          view.
        </T>
        {s.profiles.map((p) => (
          <Btn
            key={p.id}
            label={"Choose " + p.name}
            text={p.name + (p.id === s.active ? "  ·  Current" : "")}
            kind={p.id === s.active ? "solid" : "soft"}
            style={{
              minHeight: 64,
              justifyContent: "flex-start",
              paddingHorizontal: 18,
            }}
            icon={p.id === s.active ? Check : UserRound}
            onPress={() => s.switchTo(p.id)}
          />
        ))}
        {(!s.locked || !!service) &&
          (adding ? (
            <View style={{ gap: 12, marginTop: 14 }}>
              <T bold size={19}>
                New profile
              </T>
              <Input
                accessibilityLabel="Profile name"
                placeholder="Name or nickname"
                value={name}
                onChangeText={setName}
                maxLength={28}
              />
              <Btn
                label="Toggle simple mode"
                kind="soft"
                text={"Simple mode · " + (simple ? "On" : "Off")}
                onPress={() => setSimple(!simple)}
              />
              <T tone="muted">Larger text and labeled Show and Copy buttons.</T>
              {!!error && <T tone="warn">{error}</T>}
              <Btn
                label="Create profile"
                kind="solid"
                text="Create profile"
                onPress={() => {
                  if (!s.addProfile(name, simple))
                    warn("Choose a different, non-empty name.");
                }}
              />
              <Btn label="Cancel" text="Cancel" onPress={() => form(false)} />
            </View>
          ) : (
            <Btn
              label="New profile"
              kind="accent"
              icon={Plus}
              text="New profile"
              onPress={() => form(true)}
            />
          ))}
        <T size={13} tone="muted">
          {service
            ? "Each profile has its own master password. Names are visible while locked."
            : "Preview profiles organize examples only. Anyone can open either demo."}
        </T>
      </Scroll>
    </>
  );
}
function DeviceSettings() {
  const s = useVault(),
    h = s.headers.find((x) => x.id === s.active);
  const [confirm, ask] = useState(false);
  const enabled = h?.biometric ?? false;
  return (
    <>
      <T bold size={18}>
        Local security
      </T>
      <T bold>Lock after inactivity</T>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        {[30, 60, 300, 900].map((seconds) => {
          const text = seconds === 30 ? "30 sec" : seconds / 60 + " min";
          return (
            <Btn
              key={seconds}
              kind={seconds === s.idle ? "solid" : "soft"}
              label={text + (seconds === s.idle ? ", selected" : "")}
              text={text}
              style={{ minHeight: 48, paddingHorizontal: 12 }}
              onPress={() => useVault.setState({ idle: seconds })}
            />
          );
        })}
      </View>
      <T tone="muted">
        Typing and tapping restart the timer. Leaving Fold locks it immediately.
        The timer resets to 5 minutes on restart.
      </T>
      <T bold>Biometric unlock · {enabled ? "On" : "Off"}</T>
      {enabled ? (
        <Btn
          label="Turn off biometrics"
          text="Turn off biometrics"
          kind="soft"
          onPress={() => s.biometric(false)}
        />
      ) : !s.biometricIssue ? (
        confirm ? (
          <>
            <T tone="warn">
              Anyone whose biometrics are enrolled on this phone may open this
              profile. Keep your master password for fallback.
            </T>
            <Btn
              label="Enable for this profile"
              text="Enable for this profile"
              kind="solid"
              onPress={() => {
                ask(false);
                void s.biometric(true);
              }}
            />
            <Btn label="Cancel" text="Cancel" onPress={() => ask(false)} />
          </>
        ) : (
          <Btn
            label="Set up biometrics"
            icon={Fingerprint}
            text="Set up biometrics"
            kind="soft"
            onPress={() => ask(true)}
          />
        )
      ) : (
        <Btn
          icon={Fingerprint}
          label="Check biometric access again"
          text="Check again"
          kind="soft"
          onPress={s.refreshBiometrics}
        />
      )}
      {!!s.biometricIssue && <T tone="muted">{s.biometricIssue}</T>}
      <T tone="muted">
        This device only. There is no backup or password reset yet.
      </T>
    </>
  );
}
export function Settings() {
  const s = useVault(),
    p = current(s);
  return (
    <>
      <Header title="Settings" />
      <Scroll>
        <T tone="gold" bold>
          {p.name}
        </T>
        <Btn
          label="Simple mode"
          kind="soft"
          text={"Simple mode · " + (p.simple ? "On" : "Off")}
          onPress={s.simple}
        />
        <T tone="muted">
          Use larger labels and fewer controls for this profile.
        </T>
        <Btn
          label="Switch theme"
          kind="soft"
          text={"Theme · " + (s.light ? "Porcelain" : "Obsidian")}
          onPress={() => useVault.setState({ light: !s.light })}
        />
        {service ? (
          <DeviceSettings />
        ) : (
          <>
            <Btn
              label="Clipboard countdown"
              kind="soft"
              text={"Copy timer · " + s.limit + " seconds"}
              onPress={() =>
                useVault.setState({ limit: s.limit === 30 ? 60 : 30 })
              }
            />
            <T bold size={18} style={{ marginTop: 8 }}>
              Tools
            </T>
            <Btn
              label="Backup and restore"
              icon={Cloud}
              kind="soft"
              text="Backup and restore"
              onPress={() => s.open("Recovery")}
            />
            <Btn
              label="Generator"
              icon={KeyRound}
              text="Password generator"
              kind="soft"
              onPress={() => s.open("Generator")}
            />
            <T tone="muted">Demo only. No changes are saved after a restart.</T>
          </>
        )}
      </Scroll>
    </>
  );
}
export function Recovery() {
  const s = useVault(),
    p = current(s),
    [step, show] = useState<"home" | "backup" | "restore" | "done">("home");
  const last = s.copies[p.id];
  return (
    <>
      <Header title="Backup and restore" back={() => s.open("Settings")} />
      <Scroll>
        <T tone="gold" bold>
          {p.name} · Practice only
        </T>
        <T tone="muted">
          Nothing is uploaded or saved. This rehearsal disappears when the app
          closes.
        </T>
        {step === "home" && (
          <>
            <T bold size={20}>
              {last ? "Practice copy ready" : "No practice copy yet"}
            </T>
            {last && (
              <T>
                {last.items.length} entries · {last.time}
              </T>
            )}
            <Btn
              label="Preview backup"
              text="Back up now"
              icon={Cloud}
              kind="solid"
              onPress={() => show("backup")}
            />
            <Btn
              label="Preview restore"
              text="Restore a backup"
              kind="soft"
              onPress={() => show("restore")}
            />
            <T bold size={18} style={{ marginTop: 14 }}>
              If you lose your phone
            </T>
            <T tone="muted">
              The planned service will need an internet connection, account
              access and a separate recovery key. Keep the key somewhere safe
              away from the phone.
            </T>
            <T tone="muted">Everyday use stays offline. No automatic sync.</T>
          </>
        )}
        {step === "backup" && (
          <>
            <T bold size={21}>
              Practice backing up {p.items.length} entries?
            </T>
            <T>
              Only {p.name} is included. This replaces the previous practice
              copy.
            </T>
            <Btn
              label="Make practice copy"
              kind="solid"
              text="Make practice copy"
              onPress={() => {
                s.backupDemo();
                show("home");
              }}
            />
          </>
        )}
        {step === "restore" && (
          <>
            <T bold size={20}>
              {last
                ? "Restore to a separate profile?"
                : "No practice copy found"}
            </T>
            <T>
              {last
                ? "Your existing entries will stay as they are. A real restore would require your recovery key."
                : "Try Back up now first."}
            </T>
            {last && (
              <Btn
                label="Restore a practice copy"
                text="Restore a practice copy"
                kind="solid"
                onPress={() => {
                  if (s.restoreDemo()) show("done");
                }}
              />
            )}
          </>
        )}
        {step === "done" && (
          <>
            <T bold>Practice profile created</T>
            <Btn
              label="View profiles"
              text="View profiles"
              kind="solid"
              onPress={() => s.open("Profiles")}
            />
          </>
        )}
        {step !== "home" && (
          <Btn label="Go back" text="Back" onPress={() => show("home")} />
        )}
      </Scroll>
    </>
  );
}
export function Generator() {
  const [i, next] = useState(0),
    s = useVault();
  return (
    <>
      <Header title="Generator" back={() => s.open("Settings")} />
      <Scroll>
        <T tone="muted">
          These are preset examples. Never use them as passwords.
        </T>
        <T mono size={21} style={{ marginVertical: 24 }}>
          {["Himal#Sample!72", "Pine_Example#345", "Paper!Mock7921"][i]}
        </T>
        <Btn
          label="Next example"
          text="Next example"
          kind="solid"
          onPress={() => next((i + 1) % 3)}
        />
        <Btn
          label="Copy example"
          text="Copy example"
          icon={Copy}
          onPress={() => {
            if (!service && !s.locked)
              useVault.setState({
                notice: { result: "demo", end: Date.now() + s.limit * 1000 },
              });
          }}
        />
      </Scroll>
    </>
  );
}

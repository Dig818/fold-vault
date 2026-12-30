// expo-asset reads expo.EventEmitter during import, before App can render.
// Keep this module ahead of Expo and free of any imports that load Expo.
if (process.env.EXPO_OS === "android" && !globalThis.expo?.EventEmitter) {
  const { TurboModuleRegistry } = require("react-native") as typeof import("react-native");
  const core = TurboModuleRegistry.get<
    import("react-native").TurboModule & { installModules(): boolean }
  >("ExpoModulesCore");

  // Android can return from installModules before the React instance is ready.
  // Retry once while the native installer waits for the instance.
  for (let attempt = 0; core && attempt < 2; attempt++) {
    core.installModules();
    if (globalThis.expo?.EventEmitter) break;
  }

  if (!globalThis.expo?.EventEmitter) {
    throw new Error(
      "Expo native modules did not initialize. Restart Expo Go for SDK 58 " +
        "or rebuild the Android app with the installed native dependencies.",
    );
  }
}

export {};

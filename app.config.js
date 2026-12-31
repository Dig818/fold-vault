// Keep the regular preview universal. A single CPU architecture reduces
// the direct download for ARM64 phones without changing the vault format.
module.exports = ({ config }) => {
  const usb = process.env.FOLD_USB_DEV === "1";
  const plugins = [...config.plugins];
  if (process.env.FOLD_ARM64_ONLY === "1") {
    plugins.push([
      "expo-build-properties",
      { android: { buildArchs: ["arm64-v8a"] } },
    ]);
  }
  // Disable Expo's automatic deep link in the offline preview as well.
  plugins.push([
    "expo-dev-client",
    {
      addGeneratedScheme: false,
      launchMode: "launcher",
      skipOnboarding: true,
      showMenuAtLaunch: false,
      toolsButton: false,
    },
  ]);
  if (!usb) return { ...config, plugins };

  // Only the separate Android development client needs to reach Metro.
  return {
    ...config,
    name: "Fold Dev",
    scheme: "fold-dev",
    android: {
      ...config.android,
      package: "dev.foldvault.usb",
      blockedPermissions: config.android.blockedPermissions.filter(
        (permission) =>
          permission !== "android.permission.INTERNET" &&
          permission !== "android.permission.ACCESS_NETWORK_STATE",
      ),
    },
    plugins,
  };
};

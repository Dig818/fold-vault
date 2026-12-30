// Keep the regular preview universal. A single CPU architecture reduces
// the direct download for ARM64 phones without changing the vault format.
module.exports = ({ config }) => {
  if (process.env.FOLD_ARM64_ONLY !== "1") return config;
  return {
    ...config,
    plugins: [
      ...config.plugins,
      ["expo-build-properties", { android: { buildArchs: ["arm64-v8a"] } }],
    ],
  };
};

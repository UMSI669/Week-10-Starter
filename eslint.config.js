const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    // This app does not enable React Compiler. Its existing effect-driven UI and
    // Skia/Reanimated shared values need the standard hook checks, not compiler diagnostics.
    rules: {
      'react-hooks/set-state-in-effect': 'off',
      'react-hooks/immutability': 'off',
      'react-hooks/purity': 'off',
    },
  },
  { ignores: ['dist/**', 'demo/**', '.expo/**'] },
]);

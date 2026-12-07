import type { ConfigContext, ExpoConfig } from 'expo/config';

export default ({ config }: ConfigContext): ExpoConfig => {
  const iosKey = process.env.GOOGLE_MAPS_IOS_API_KEY?.trim();
  const androidKey = process.env.GOOGLE_MAPS_ANDROID_API_KEY?.trim();
  return {
    ...config,
    name: config.name ?? 'PantryShare',
    slug: config.slug ?? 'Week-10-Starter',
    ios: { ...config.ios, bundleIdentifier: config.ios?.bundleIdentifier ?? 'com.pantryshare.app' },
    android: { ...config.android, package: config.android?.package ?? 'com.pantryshare.app' },
    plugins: [
      ...(config.plugins ?? []),
      ['react-native-maps', {
        ...(iosKey ? { iosGoogleMapsApiKey: iosKey } : {}),
        ...(androidKey ? { androidGoogleMapsApiKey: androidKey } : {}),
      }],
      ['expo-location', {
        locationWhenInUsePermission: 'PantryShare uses your location to find food pickups near you.',
        isIosBackgroundLocationEnabled: false,
        isAndroidBackgroundLocationEnabled: false,
      }],
    ],
    // Expose configuration presence only, never native API keys, to JS.
    extra: {
      ...config.extra,
      googleMaps: { iosConfigured: !!iosKey, androidConfigured: !!androidKey },
    },
  };
};

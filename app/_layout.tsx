import { DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { Platform } from 'react-native';
import 'react-native-reanimated';

import { colors } from '@/constants/theme';
import { PantryProvider } from '@/context/PantryContext';

export {
  // Catch any errors thrown by the Layout component.
  ErrorBoundary,
} from 'expo-router';

export const unstable_settings = {
  anchor: '(tabs)',
};

const PantryTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: colors.sage700,
    background: colors.cream,
    card: colors.cream,
    text: colors.ink,
    border: colors.border,
  },
};

export default function RootLayout() {
  // On web the dev server pre-renders pages (needed for the /api routes), but Skia and the map
  // only exist in the browser. So on web we render nothing on the server and draw after mount.
  const [ready, setReady] = useState(Platform.OS !== 'web');
  useEffect(() => setReady(true), []);
  if (!ready) return null;

  return (
    <PantryProvider>
      <ThemeProvider value={PantryTheme}>
        <StatusBar style="dark" />
        <Stack
          screenOptions={{
            headerTintColor: colors.sage700,
            headerTitleStyle: { fontWeight: '700', color: colors.ink },
            headerShadowVisible: false,
            headerBackButtonDisplayMode: 'minimal',
          }}>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="listing/[id]" options={{ headerShown: false }} />
          <Stack.Screen name="pickups" options={{ title: 'My Pickups' }} />        </Stack>
      </ThemeProvider>
    </PantryProvider>
  );
}

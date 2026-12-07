import * as Linking from 'expo-linking';

export async function openTripNavigation(url: string): Promise<void> {
  await Linking.openURL(url);
}

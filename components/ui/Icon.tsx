/**
 * Cross-platform icon wrapper around expo-symbols (bundled in Expo Go).
 * SF Symbols on iOS, Material Symbols on Android/web.
 */
import { SymbolView, SymbolViewProps } from 'expo-symbols';
import { ColorValue, StyleProp, ViewStyle } from 'react-native';

import { colors } from '@/constants/theme';

const ICONS = {
  search: { ios: 'magnifyingglass', android: 'search', web: 'search' },
  filter: { ios: 'slider.horizontal.3', android: 'tune', web: 'tune' },
  heart: { ios: 'heart', android: 'favorite_border', web: 'favorite_border' },
  heartFill: { ios: 'heart.fill', android: 'favorite', web: 'favorite' },
  location: { ios: 'mappin.and.ellipse', android: 'location_on', web: 'location_on' },
  clock: { ios: 'clock', android: 'schedule', web: 'schedule' },
  store: { ios: 'storefront', android: 'storefront', web: 'storefront' },
  home: { ios: 'house.fill', android: 'home', web: 'home' },
  close: { ios: 'xmark', android: 'close', web: 'close' },
  check: { ios: 'checkmark.circle.fill', android: 'check_circle', web: 'check_circle' },
  leaf: { ios: 'leaf.fill', android: 'eco', web: 'eco' },
  plus: { ios: 'plus.circle.fill', android: 'add_circle', web: 'add_circle' },
  map: { ios: 'map.fill', android: 'map', web: 'map' },
  meals: { ios: 'fork.knife', android: 'restaurant', web: 'restaurant' },
  person: { ios: 'person.crop.circle.fill', android: 'person', web: 'person' },
  groceries: { ios: 'basket.fill', android: 'shopping_basket', web: 'shopping_basket' },
  baking: { ios: 'birthday.cake.fill', android: 'bakery_dining', web: 'bakery_dining' },
  back: { ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' },
  sparkles: { ios: 'sparkles', android: 'auto_awesome', web: 'auto_awesome' },
  calendar: { ios: 'calendar.badge.checkmark', android: 'event_available', web: 'event_available' },
  nearMe: { ios: 'location.fill', android: 'near_me', web: 'near_me' },
  box: { ios: 'shippingbox.fill', android: 'inventory_2', web: 'inventory_2' },
  all: { ios: 'square.grid.2x2.fill', android: 'grid_view', web: 'grid_view' },
  thermometer: { ios: 'thermometer.medium', android: 'thermostat', web: 'thermostat' },
  warning: { ios: 'exclamationmark.triangle.fill', android: 'warning', web: 'warning' },
  star: { ios: 'star.fill', android: 'star', web: 'star' },
  seal: { ios: 'checkmark.seal.fill', android: 'verified', web: 'verified' },
  shield: { ios: 'lock.shield.fill', android: 'shield_lock', web: 'shield_lock' },
  tag: { ios: 'tag.fill', android: 'sell', web: 'sell' },
  refresh: { ios: 'arrow.counterclockwise', android: 'refresh', web: 'refresh' },
  chevronRight: { ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' },
  tap: { ios: 'hand.tap.fill', android: 'touch_app', web: 'touch_app' },
} satisfies Record<string, SymbolViewProps['name']>;

export type IconName = keyof typeof ICONS;

interface IconProps {
  name: IconName;
  size?: number;
  color?: ColorValue;
  style?: StyleProp<ViewStyle>;
}

export function Icon({ name, size = 20, color = colors.ink, style }: IconProps) {
  return (
    <SymbolView
      name={ICONS[name]}
      size={size}
      tintColor={color}
      style={[{ width: size, height: size }, style]}
      resizeMode="scaleAspectFit"
    />
  );
}

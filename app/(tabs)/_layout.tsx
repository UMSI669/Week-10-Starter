import { Tabs } from 'expo-router';

import { Icon, IconName } from '@/components/ui/Icon';
import { colors } from '@/constants/theme';

const TABS: { name: string; title: string; icon: IconName }[] = [
  { name: 'index', title: 'Discover', icon: 'search' },
  { name: 'nearby', title: 'Nearby', icon: 'map' },
  { name: 'recipes', title: 'AI Recipes', icon: 'sparkles' },
  { name: 'share', title: 'Share', icon: 'plus' },
  { name: 'profile', title: 'Profile', icon: 'person' },
];

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.sage700,
        tabBarInactiveTintColor: colors.inkMuted,
        tabBarLabelStyle: { fontSize: 11, fontWeight: '700' },
        tabBarStyle: {
          backgroundColor: colors.white,
          borderTopColor: colors.border,
        },
      }}>
      {TABS.map((t) => (
        <Tabs.Screen
          key={t.name}
          name={t.name}
          options={{
            title: t.title,
            tabBarIcon: ({ color }) => <Icon name={t.icon} size={24} color={color} />,
          }}
        />
      ))}
    </Tabs>
  );
}

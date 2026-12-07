import { router, Stack } from 'expo-router';
import { View } from 'react-native';

import { EmptyState } from '@/components/discover/EmptyState';
import { colors } from '@/constants/theme';

export default function NotFoundScreen() {
  return (
    <>
      <Stack.Screen options={{ title: 'Not found' }} />
      <View style={{ flex: 1, justifyContent: 'center', backgroundColor: colors.cream }}>
        <EmptyState
          icon="box"
          title="This page doesn’t exist"
          message="Let’s get you back to the food."
          actionLabel="Go to Discover"
          onAction={() => router.replace('/')}
        />
      </View>
    </>
  );
}

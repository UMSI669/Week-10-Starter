/**
 * SKIA — Animated gradient + soft drifting shapes behind screen headers.
 *
 * A vertical sage→cream gradient with three blurred "blobs" that slowly
 * drift. Respects the OS Reduce Motion setting.
 */
import { BlurMask, Canvas, Circle, LinearGradient, Rect, vec } from '@shopify/react-native-skia';
import { useEffect } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import {
  cancelAnimation,
  Easing,
  useDerivedValue,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { colors } from '@/constants/theme';

export function DecorativeBackdrop({ height = 260 }: { height?: number }) {
  const { width } = useWindowDimensions();
  const reduceMotion = useReducedMotion();
  const t = useSharedValue(0);

  useEffect(() => {
    if (reduceMotion) return;
    t.value = withRepeat(withTiming(1, { duration: 9000, easing: Easing.inOut(Easing.sin) }), -1, true);
    return () => cancelAnimation(t);
  }, [reduceMotion, t]);

  const blobA = useDerivedValue(() => vec(width - 30 + t.value * 26, 10 + t.value * 18));
  const blobB = useDerivedValue(() => vec(width - 150 - t.value * 30, 110 - t.value * 14));
  const blobC = useDerivedValue(() => vec(-10 + t.value * 22, 30 + t.value * 10));

  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { height }]}>
      <Canvas style={{ width, height }}>
        <Rect x={0} y={0} width={width} height={height}>
          <LinearGradient start={vec(0, 0)} end={vec(0, height)} colors={[colors.sage50, colors.cream]} />
        </Rect>
        <Circle c={blobA} r={130} color={colors.sage100}>
          <BlurMask blur={24} style="normal" />
        </Circle>
        <Circle c={blobB} r={64} color={colors.honeySoft} opacity={0.9}>
          <BlurMask blur={20} style="normal" />
        </Circle>
        <Circle c={blobC} r={95} color={colors.sage100} opacity={0.7}>
          <BlurMask blur={28} style="normal" />
        </Circle>
      </Canvas>
    </View>
  );
}

/**
 * SKIA — Loading shimmer.
 *
 * Gray placeholder blocks with a soft band of light sweeping across them,
 * shown while content is "loading" (e.g. while AI recipe ideas generate).
 * One gradient is shared across every block, so they shimmer in sync.
 */
import { Canvas, Circle, Group, LinearGradient, RoundedRect, vec } from '@shopify/react-native-skia';
import { useEffect, useState } from 'react';
import { LayoutChangeEvent, View } from 'react-native';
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

/** A card-shaped skeleton: circle on the left, three text lines on the right. */
export function ShimmerCard({ height = 96 }: { height?: number }) {
  const reduceMotion = useReducedMotion();
  const [width, setWidth] = useState(0);
  const x = useSharedValue(0);

  useEffect(() => {
    if (reduceMotion || width === 0) return;
    x.value = 0;
    x.value = withRepeat(withTiming(1, { duration: 1200, easing: Easing.inOut(Easing.quad) }), -1);
    return () => cancelAnimation(x);
  }, [reduceMotion, width, x]);

  const start = useDerivedValue(() => vec(-width + x.value * width * 2, 0), [width]);
  const end = useDerivedValue(() => vec(x.value * width * 2, 0), [width]);

  const onLayout = (e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width);
  const r = height * 0.32;
  const textX = 16 + r * 2 + 16;

  return (
    <View onLayout={onLayout} style={{ height }} accessibilityLabel="Loading">
      {width > 0 && (
        <Canvas style={{ width, height }}>
          <RoundedRect x={0} y={0} width={width} height={height} r={20} color={colors.white} />
          <Group>
            <Circle cx={16 + r} cy={height / 2} r={r} />
            <RoundedRect x={textX} y={height * 0.24} width={(width - textX - 16) * 0.75} height={14} r={7} />
            <RoundedRect x={textX} y={height * 0.46} width={(width - textX - 16) * 0.5} height={11} r={5.5} />
            <RoundedRect x={textX} y={height * 0.64} width={(width - textX - 16) * 0.62} height={11} r={5.5} />
            <LinearGradient start={start} end={end} colors={[colors.creamDeep, '#FBF8F2', colors.creamDeep]} />
          </Group>
        </Canvas>
      )}
    </View>
  );
}

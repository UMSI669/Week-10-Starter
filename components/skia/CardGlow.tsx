/**
 * SKIA — Selection glow for a whole card.
 *
 * A honey → terracotta gradient border that spins around the card's edge
 * with a soft blurred halo. It fades in when `active` turns on and fades out
 * when it turns off; it only spins while visible.
 */
import { BlurMask, Canvas, RoundedRect, SweepGradient, vec, type Transforms3d } from '@shopify/react-native-skia';
import { useEffect, useState } from 'react';
import { LayoutChangeEvent, StyleSheet, View } from 'react-native';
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

interface CardGlowProps {
  active: boolean;
  radius: number;
}

const HALO = [colors.honey, colors.terracotta, colors.honeySoft, colors.honey];
const LINE = [colors.honey, colors.terracotta, colors.white, colors.honey];

export function CardGlow({ active, radius }: CardGlowProps) {
  const reduceMotion = useReducedMotion();
  const [size, setSize] = useState({ w: 0, h: 0 });
  const spin = useSharedValue(0);
  const visible = useSharedValue(active ? 1 : 0);

  useEffect(() => {
    visible.value = reduceMotion ? (active ? 1 : 0) : withTiming(active ? 1 : 0, { duration: active ? 180 : 320 });
    if (active && !reduceMotion) {
      spin.value = 0;
      spin.value = withRepeat(withTiming(Math.PI * 2, { duration: 2800, easing: Easing.linear }), -1);
    } else {
      cancelAnimation(spin);
    }
    return () => cancelAnimation(spin);
  }, [active, reduceMotion, spin, visible]);

  const spinT = useDerivedValue<Transforms3d>(() => [{ rotate: spin.value }]);
  const haloOpacity = useDerivedValue(() => visible.value * 0.75);

  const onLayout = (e: LayoutChangeEvent) =>
    setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height });

  const { w, h } = size;
  const c = vec(w / 2, h / 2);
  const inset = 2;

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill} onLayout={onLayout}>
      {w > 0 && (
        <Canvas style={{ width: w, height: h }}>
          <RoundedRect
            x={inset}
            y={inset}
            width={w - inset * 2}
            height={h - inset * 2}
            r={radius - inset}
            style="stroke"
            strokeWidth={7}
            opacity={haloOpacity}>
            <SweepGradient c={c} origin={c} transform={spinT} colors={HALO} />
            <BlurMask blur={7} style="solid" />
          </RoundedRect>
          <RoundedRect
            x={inset}
            y={inset}
            width={w - inset * 2}
            height={h - inset * 2}
            r={radius - inset}
            style="stroke"
            strokeWidth={3}
            opacity={visible}>
            <SweepGradient c={c} origin={c} transform={spinT} colors={LINE} />
          </RoundedRect>
        </Canvas>
      )}
    </View>
  );
}

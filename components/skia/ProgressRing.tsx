/**
 * SKIA — Animated progress ring.
 *
 * Reusable for: recipe-match %, PantryPoints achievements, food availability,
 * and pickup countdowns. The arc animates from 0 → progress with Reanimated;
 * Skia reads the shared value directly on the UI thread (no React re-renders).
 */
import { Canvas, Path, SweepGradient, vec } from '@shopify/react-native-skia';
import { ReactNode, useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { Easing, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';

import { colors as palette } from '@/constants/theme';

interface ProgressRingProps {
  /** 0 – 1 */
  progress: number;
  size?: number;
  strokeWidth?: number;
  /** Gradient along the arc: [start, end] */
  gradient?: [string, string];
  trackColor?: string;
  /** Rendered in the middle of the ring (e.g. a % label). */
  children?: ReactNode;
}

/** SVG circle path that starts at 12 o'clock and runs clockwise. */
const circlePath = (c: number, r: number) =>
  `M ${c} ${c - r} A ${r} ${r} 0 1 1 ${c} ${c + r} A ${r} ${r} 0 1 1 ${c} ${c - r}`;

export function ProgressRing({
  progress,
  size = 96,
  strokeWidth = 10,
  gradient = [palette.sage300, palette.sage600],
  trackColor = palette.sage50,
  children,
}: ProgressRingProps) {
  const reduceMotion = useReducedMotion();
  const target = Math.max(0, Math.min(1, progress));
  const end = useSharedValue(reduceMotion ? target : 0);

  useEffect(() => {
    end.value = reduceMotion
      ? target
      : withTiming(target, { duration: 900, easing: Easing.out(Easing.cubic) });
  }, [target, reduceMotion, end]);

  const c = size / 2;
  const r = (size - strokeWidth) / 2;
  const path = circlePath(c, r);

  return (
    <View style={{ width: size, height: size }}>
      <Canvas style={{ width: size, height: size }}>
        <Path path={path} style="stroke" strokeWidth={strokeWidth} color={trackColor} />
        <Path path={path} style="stroke" strokeWidth={strokeWidth} strokeCap="round" start={0} end={end}>
          {/* Rotate the sweep so the gradient begins at 12 o'clock with the arc. */}
          <SweepGradient c={vec(c, c)} colors={gradient} origin={vec(c, c)} transform={[{ rotate: -Math.PI / 2 }]} />
        </Path>
      </Canvas>
      {children && <View style={[StyleSheet.absoluteFill, styles.center]}>{children}</View>}
    </View>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
});

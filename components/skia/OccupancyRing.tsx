/**
 * SKIA — Custom occupancy ring.
 *
 * A segmented donut: each segment is one slice of the whole (e.g. portions
 * claimed per category), and whatever is left over shows as the track.
 * Segments sweep in on mount and glide to new sizes when the data changes,
 * all on the UI thread via Reanimated shared values.
 */
import { Canvas, Path } from '@shopify/react-native-skia';
import { ReactNode, useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import {
  Easing,
  SharedValue,
  useDerivedValue,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { colors } from '@/constants/theme';

export interface RingSegment {
  key: string;
  value: number;
  color: string;
}

interface OccupancyRingProps {
  segments: RingSegment[];
  /** The whole the segments are measured against. Defaults to the sum of segments. */
  total?: number;
  size?: number;
  strokeWidth?: number;
  trackColor?: string;
  children?: ReactNode;
}

/** Circle that starts at 12 o'clock and runs clockwise. */
const circlePath = (c: number, r: number) =>
  `M ${c} ${c - r} A ${r} ${r} 0 1 1 ${c} ${c + r} A ${r} ${r} 0 1 1 ${c} ${c - r}`;

export function OccupancyRing({
  segments,
  total,
  size = 140,
  strokeWidth = 14,
  trackColor = colors.creamDeep,
  children,
}: OccupancyRingProps) {
  const reduceMotion = useReducedMotion();
  const reveal = useSharedValue(reduceMotion ? 1 : 0);

  useEffect(() => {
    reveal.value = reduceMotion ? 1 : withTiming(1, { duration: 1100, easing: Easing.out(Easing.cubic) });
  }, [reduceMotion, reveal]);

  const c = size / 2;
  const r = (size - strokeWidth) / 2;
  const path = circlePath(c, r);
  // Round caps poke out by half the stroke on each end — leave room so slices don't touch.
  const gap = (strokeWidth / 2 + 1.5) / (2 * Math.PI * r);

  const sum = segments.reduce((s, seg) => s + seg.value, 0);
  const whole = Math.max(total ?? sum, sum, 1);

  let cursor = 0;
  const arcs = segments.map((seg) => {
    const from = cursor / whole;
    cursor += seg.value;
    return { ...seg, from, to: cursor / whole };
  });

  return (
    <View style={{ width: size, height: size }}>
      <Canvas style={{ width: size, height: size }}>
        <Path path={path} style="stroke" strokeWidth={strokeWidth} color={trackColor} />
        {arcs.map((a) => (
          <Arc
            key={a.key}
            path={path}
            from={a.from}
            to={a.to}
            color={a.color}
            gap={gap}
            strokeWidth={strokeWidth}
            reveal={reveal}
            animate={!reduceMotion}
          />
        ))}
      </Canvas>
      {children && <View style={[StyleSheet.absoluteFill, styles.center]}>{children}</View>}
    </View>
  );
}

function Arc({
  path,
  from,
  to,
  color,
  gap,
  strokeWidth,
  reveal,
  animate,
}: {
  path: string;
  from: number;
  to: number;
  color: string;
  gap: number;
  strokeWidth: number;
  reveal: SharedValue<number>;
  animate: boolean;
}) {
  const fromV = useSharedValue(from);
  const toV = useSharedValue(to);

  useEffect(() => {
    const cfg = { duration: 650, easing: Easing.inOut(Easing.cubic) };
    fromV.value = animate ? withTiming(from, cfg) : from;
    toV.value = animate ? withTiming(to, cfg) : to;
  }, [from, to, animate, fromV, toV]);

  const start = useDerivedValue(() => Math.min(1, fromV.value + gap));
  const end = useDerivedValue(() => Math.max(start.value, Math.min(toV.value - gap, reveal.value)));
  // Hide slices too small to draw (otherwise the round cap leaves a dot).
  const opacity = useDerivedValue(() => (end.value - start.value > 0.002 ? 1 : 0));

  return (
    <Path
      path={path}
      style="stroke"
      strokeWidth={strokeWidth}
      strokeCap="round"
      color={color}
      start={start}
      end={end}
      opacity={opacity}
    />
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
});

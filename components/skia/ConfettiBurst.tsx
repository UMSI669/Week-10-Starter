/**
 * SKIA — Celebration burst.
 *
 * Plays a one-shot burst of leaf-colored confetti when `trigger` changes
 * (e.g. when a pickup is reserved). One shared progress value drives every
 * particle's path, spin, and fade — no per-frame React work.
 * Skipped entirely when the OS Reduce Motion setting is on.
 */
import { Canvas, Circle, Group, RoundedRect, type Transforms3d } from '@shopify/react-native-skia';
import { useEffect, useMemo, useState } from 'react';
import { LayoutChangeEvent, StyleSheet, View } from 'react-native';
import {
  Easing,
  SharedValue,
  useDerivedValue,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { colors } from '@/constants/theme';

interface ConfettiBurstProps {
  /** Change this number to replay the burst. 0 = don't play yet. */
  trigger: number;
  /** Burst origin as a fraction of the container (0–1). */
  originX?: number;
  originY?: number;
  count?: number;
  palette?: string[];
}

interface Particle {
  angle: number;
  dist: number;
  gravity: number;
  spin: number;
  size: number;
  color: string;
  round: boolean;
}

const DEFAULT_PALETTE = [colors.sage500, colors.sage300, colors.honey, colors.terracotta, colors.sage700];

export function ConfettiBurst({
  trigger,
  originX = 0.5,
  originY = 0.3,
  count = 28,
  palette = DEFAULT_PALETTE,
}: ConfettiBurstProps) {
  const reduceMotion = useReducedMotion();
  const [size, setSize] = useState({ w: 0, h: 0 });
  // Starts "finished" so nothing shows until the first trigger.
  const progress = useSharedValue(1);

  const particles = useMemo<Particle[]>(
    () =>
      Array.from({ length: count }, (_, i) => ({
        // Mostly upward fan, with some spread to the sides.
        angle: -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.4,
        dist: 60 + Math.random() * 90,
        gravity: 70 + Math.random() * 60,
        spin: (Math.random() - 0.5) * 12,
        size: 6 + Math.random() * 6,
        color: palette[i % palette.length],
        round: i % 3 === 0,
      })),
    // New random particles on every trigger.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [trigger, count],
  );

  useEffect(() => {
    if (trigger === 0 || reduceMotion) return;
    progress.value = withSequence(
      withTiming(0, { duration: 0 }),
      withTiming(1, { duration: 1500, easing: Easing.out(Easing.quad) }),
    );
  }, [trigger, reduceMotion, progress]);

  if (reduceMotion) return null;

  const onLayout = (e: LayoutChangeEvent) =>
    setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height });

  const ox = size.w * originX;
  const oy = size.h * originY;

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill} onLayout={onLayout}>
      {size.w > 0 && (
        <Canvas style={{ width: size.w, height: size.h }}>
          {particles.map((p, i) => (
            <Piece key={`${trigger}-${i}`} p={p} ox={ox} oy={oy} progress={progress} />
          ))}
        </Canvas>
      )}
    </View>
  );
}

function Piece({ p, ox, oy, progress }: { p: Particle; ox: number; oy: number; progress: SharedValue<number> }) {
  const transform = useDerivedValue<Transforms3d>(() => {
    const t = progress.value;
    return [
      { translateX: ox + Math.cos(p.angle) * p.dist * t },
      { translateY: oy + Math.sin(p.angle) * p.dist * t + p.gravity * t * t },
      { rotate: p.spin * t },
    ];
  }, [ox, oy]);
  const opacity = useDerivedValue(() => (progress.value >= 1 ? 0 : 1 - progress.value * progress.value));

  return (
    <Group transform={transform} opacity={opacity}>
      {p.round ? (
        <Circle cx={0} cy={0} r={p.size / 2} color={p.color} />
      ) : (
        <RoundedRect x={-p.size / 2} y={-p.size / 4} width={p.size} height={p.size / 2} r={1.5} color={p.color} />
      )}
    </Group>
  );
}

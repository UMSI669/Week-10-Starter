/**
 * SKIA — Pickup countdown dial.
 *
 * A clock-face with tick marks and an arc showing how much of the pickup
 * window is left. The arc shifts sage → honey → terracotta as pickup gets
 * close, and a dot rides the arc's leading edge.
 */
import { Canvas, Circle, Path, Skia } from '@shopify/react-native-skia';
import { useEffect, useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Easing, useDerivedValue, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';

import { colors } from '@/constants/theme';

interface PickupCountdownProps {
  minutesLeft: number;
  /** Full length of the countdown, in minutes. */
  windowMinutes?: number;
  size?: number;
  /** Show the "42m" label in the middle. */
  showLabel?: boolean;
}

const circlePath = (c: number, r: number) =>
  `M ${c} ${c - r} A ${r} ${r} 0 1 1 ${c} ${c + r} A ${r} ${r} 0 1 1 ${c} ${c - r}`;

export function countdownColor(minutesLeft: number) {
  if (minutesLeft <= 15) return colors.terracotta;
  if (minutesLeft <= 45) return colors.honey;
  return colors.sage600;
}

export function formatMinutes(m: number) {
  if (m <= 0) return 'Now';
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  const rest = m % 60;
  return rest ? `${h}h ${rest}m` : `${h}h`;
}

export function PickupCountdown({ minutesLeft, windowMinutes = 120, size = 72, showLabel = true }: PickupCountdownProps) {
  const reduceMotion = useReducedMotion();
  const target = Math.max(0, Math.min(1, minutesLeft / windowMinutes));
  const frac = useSharedValue(reduceMotion ? target : 0);

  useEffect(() => {
    frac.value = reduceMotion ? target : withTiming(target, { duration: 800, easing: Easing.out(Easing.cubic) });
  }, [target, reduceMotion, frac]);

  const stroke = Math.max(4, size * 0.08);
  const c = size / 2;
  const r = c - stroke / 2 - 2;
  const arcPath = circlePath(c, r);
  const color = countdownColor(minutesLeft);

  // 12 tick marks just inside the arc, like hour marks on a watch.
  const ticks = useMemo(() => {
    const b = Skia.PathBuilder.Make();
    const outer = r - stroke * 0.9;
    const inner = outer - Math.max(3, size * 0.06);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
      b.moveTo(c + Math.cos(a) * inner, c + Math.sin(a) * inner);
      b.lineTo(c + Math.cos(a) * outer, c + Math.sin(a) * outer);
    }
    return b.detach();
  }, [c, r, stroke, size]);

  const dotX = useDerivedValue(() => c + Math.cos(frac.value * Math.PI * 2 - Math.PI / 2) * r);
  const dotY = useDerivedValue(() => c + Math.sin(frac.value * Math.PI * 2 - Math.PI / 2) * r);
  const dotOpacity = useDerivedValue(() => (frac.value > 0.01 ? 1 : 0));

  return (
    <View
      style={{ width: size, height: size }}
      accessibilityLabel={minutesLeft > 0 ? `Pickup in ${formatMinutes(minutesLeft)}` : 'Pickup time now'}>
      <Canvas style={{ width: size, height: size }}>
        <Circle cx={c} cy={c} r={r - stroke / 2} color={colors.white} />
        <Path path={arcPath} style="stroke" strokeWidth={stroke} color={colors.creamDeep} />
        <Path path={ticks} style="stroke" strokeWidth={1.5} strokeCap="round" color={colors.border} />
        <Path path={arcPath} style="stroke" strokeWidth={stroke} strokeCap="round" color={color} start={0} end={frac} />
        <Circle cx={dotX} cy={dotY} r={stroke * 0.85} color={colors.white} opacity={dotOpacity} />
        <Circle cx={dotX} cy={dotY} r={stroke * 0.45} color={color} opacity={dotOpacity} />
      </Canvas>
      {showLabel && (
        <View style={[StyleSheet.absoluteFill, styles.center]}>
          <Text style={[styles.label, { color, fontSize: Math.max(11, size * 0.2) }]}>{formatMinutes(minutesLeft)}</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
  label: { fontWeight: '800' },
});

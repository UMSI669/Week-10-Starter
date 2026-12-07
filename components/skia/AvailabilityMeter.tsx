/**
 * SKIA — Food availability indicator.
 *
 * A rounded track with a gradient fill that animates to the current level.
 * "Ending soon" listings gently pulse to draw attention.
 */
import { Canvas, LinearGradient, RoundedRect, vec } from '@shopify/react-native-skia';
import { useEffect, useState } from 'react';
import { LayoutChangeEvent, StyleSheet, Text, View } from 'react-native';
import {
  cancelAnimation,
  Easing,
  useDerivedValue,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { colors, radius } from '@/constants/theme';

interface AvailabilityMeterProps {
  left: number;
  total: number;
  /** Hours until expiry — under 6 hours shows the "ending soon" color. */
  expiresInHours: number;
  compact?: boolean;
}

export function availabilityTone(left: number, expiresInHours: number) {
  if (left <= 0)
    return {
      color: colors.inkMuted,
      soft: colors.creamDeep,
      gradient: ['#C9CFC9', colors.inkMuted] as [string, string],
      label: 'Fully reserved',
      urgent: false,
    };
  if (expiresInHours <= 6 || left === 1)
    return {
      color: colors.terracotta,
      soft: colors.terracottaSoft,
      gradient: [colors.honey, colors.terracotta] as [string, string],
      label: 'Ending soon',
      urgent: true,
    };
  return {
    color: colors.sage600,
    soft: colors.sage100,
    gradient: [colors.sage300, colors.sage600] as [string, string],
    label: 'Available',
    urgent: false,
  };
}

export function AvailabilityMeter({ left, total, expiresInHours, compact }: AvailabilityMeterProps) {
  const pct = total > 0 ? Math.max(0, Math.min(1, left / total)) : 0;
  const tone = availabilityTone(left, expiresInHours);
  const height = compact ? 6 : 10;

  const reduceMotion = useReducedMotion();
  const [width, setWidth] = useState(0);
  const progress = useSharedValue(reduceMotion ? pct : 0);
  const pulse = useSharedValue(1);

  useEffect(() => {
    progress.value = reduceMotion
      ? pct
      : withTiming(pct, { duration: 700, easing: Easing.out(Easing.cubic) });
  }, [pct, reduceMotion, progress]);

  useEffect(() => {
    if (tone.urgent && !reduceMotion) {
      pulse.value = withRepeat(
        withSequence(withTiming(0.55, { duration: 900 }), withTiming(1, { duration: 900 })),
        -1,
      );
    } else {
      cancelAnimation(pulse);
      pulse.value = 1;
    }
    return () => cancelAnimation(pulse);
  }, [tone.urgent, reduceMotion, pulse]);

  // Keep a minimum width so a nearly-empty bar still reads as a rounded pill.
  const fillWidth = useDerivedValue(() => (progress.value > 0 ? Math.max(height, width * progress.value) : 0));

  const onLayout = (e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width);

  return (
    <View style={styles.wrap} accessibilityLabel={`${left} of ${total} left. ${tone.label}`}>
      {!compact && (
        <View style={styles.row}>
          <Text style={[styles.label, { color: tone.color }]}>{tone.label}</Text>
          <Text style={styles.count}>
            {left}/{total} left
          </Text>
        </View>
      )}
      <View style={{ height, borderRadius: radius.pill }} onLayout={onLayout}>
        {width > 0 && (
          <Canvas style={{ width, height }}>
            <RoundedRect x={0} y={0} width={width} height={height} r={height / 2} color={tone.soft} />
            <RoundedRect x={0} y={0} width={fillWidth} height={height} r={height / 2} opacity={pulse}>
              <LinearGradient start={vec(0, 0)} end={vec(width, 0)} colors={tone.gradient} />
            </RoundedRect>
          </Canvas>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 6 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  label: { fontSize: 13, fontWeight: '700' },
  count: { fontSize: 13, fontWeight: '600', color: colors.inkSoft },
});

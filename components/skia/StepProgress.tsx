/**
 * SKIA — Step progress tracker.
 *
 * A track with one dot per step. The gradient fill glides to the current
 * step, finished steps get a drawn checkmark, and the current step has a
 * soft pulsing halo.
 */
import { Canvas, Circle, Group, LinearGradient, Path, RoundedRect, Skia, vec } from '@shopify/react-native-skia';
import { useEffect, useMemo, useState } from 'react';
import { LayoutChangeEvent, StyleSheet, Text, View } from 'react-native';
import {
  cancelAnimation,
  Easing,
  useDerivedValue,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { colors } from '@/constants/theme';

interface StepProgressProps {
  steps: string[];
  current: number;
}

const H = 44;
const DOT = 11;
const LABEL_W = 64;
// Leave room for the outer labels, which are wider than the dots.
const PAD = LABEL_W / 2;

export function StepProgress({ steps, current }: StepProgressProps) {
  const reduceMotion = useReducedMotion();
  const [width, setWidth] = useState(0);
  const progress = useSharedValue(current);
  const pulse = useSharedValue(0);

  useEffect(() => {
    progress.value = reduceMotion ? current : withSpring(current, { damping: 16, stiffness: 140 });
  }, [current, reduceMotion, progress]);

  useEffect(() => {
    if (reduceMotion) return;
    pulse.value = 0;
    pulse.value = withRepeat(withTiming(1, { duration: 1400, easing: Easing.out(Easing.quad) }), -1);
    return () => cancelAnimation(pulse);
  }, [reduceMotion, pulse]);

  const n = steps.length;
  const cy = DOT + 4;
  const span = Math.max(1, width - PAD * 2);
  const xAt = (i: number) => PAD + (n > 1 ? (span * i) / (n - 1) : 0);

  const fillW = useDerivedValue(() => (n > 1 ? (span * progress.value) / (n - 1) : 0), [span, n]);
  const haloX = useDerivedValue(() => PAD + (n > 1 ? (span * progress.value) / (n - 1) : 0), [span, n]);
  const haloR = useDerivedValue(() => DOT + pulse.value * 9);
  const haloO = useDerivedValue(() => 0.35 * (1 - pulse.value));

  const check = useMemo(() => {
    const b = Skia.PathBuilder.Make();
    b.moveTo(-4, 0);
    b.lineTo(-1, 3.2);
    b.lineTo(4.5, -3);
    return b.detach();
  }, []);

  const onLayout = (e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width);

  return (
    <View onLayout={onLayout} accessibilityLabel={`Step ${current + 1} of ${n}: ${steps[current]}`}>
      <View style={{ height: H - 14 }}>
        {width > 0 && (
          <Canvas style={{ width, height: H - 14 }}>
            <RoundedRect x={PAD} y={cy - 3} width={span} height={6} r={3} color={colors.creamDeep} />
            <RoundedRect x={PAD} y={cy - 3} width={fillW} height={6} r={3}>
              <LinearGradient start={vec(PAD, 0)} end={vec(PAD + span, 0)} colors={[colors.sage300, colors.sage600]} />
            </RoundedRect>

            <Circle cx={haloX} cy={cy} r={haloR} color={colors.sage500} opacity={haloO} />

            {steps.map((s, i) => {
              const done = i < current;
              const isCurrent = i === current;
              return (
                <Group key={s}>
                  <Circle cx={xAt(i)} cy={cy} r={DOT} color={done || isCurrent ? colors.sage600 : colors.white} />
                  {!done && !isCurrent && (
                    <Circle cx={xAt(i)} cy={cy} r={DOT - 1} style="stroke" strokeWidth={2} color={colors.border} />
                  )}
                  {isCurrent && <Circle cx={xAt(i)} cy={cy} r={4} color={colors.white} />}
                  {done && (
                    <Group transform={[{ translateX: xAt(i) }, { translateY: cy }]}>
                      <Path path={check} style="stroke" strokeWidth={2.4} strokeCap="round" strokeJoin="round" color={colors.white} />
                    </Group>
                  )}
                </Group>
              );
            })}
          </Canvas>
        )}
      </View>
      {/* Each label is centered under its dot. */}
      <View style={styles.labels}>
        {width > 0 &&
          steps.map((s, i) => (
            <Text
              key={s}
              style={[styles.label, { left: xAt(i) - LABEL_W / 2 }, i === current && styles.labelActive]}
              numberOfLines={1}>
              {s}
            </Text>
          ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  labels: { height: 16 },
  label: { position: 'absolute', width: LABEL_W, fontSize: 11, fontWeight: '600', color: colors.inkMuted, textAlign: 'center' },
  labelActive: { color: colors.sage700, fontWeight: '800' },
});

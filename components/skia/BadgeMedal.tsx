/**
 * SKIA — Achievement medal.
 *
 * A hexagon medal with a metallic gradient, an inner rim, and a light glint
 * that sweeps across earned medals every few seconds. Locked medals are
 * drawn in flat grays with a dashed rim.
 */
import {
  Canvas,
  DashPathEffect,
  Group,
  LinearGradient,
  Path,
  Rect,
  Skia,
  vec,
  type Transforms3d,
} from '@shopify/react-native-skia';
import { useEffect, useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import {
  cancelAnimation,
  Easing,
  useDerivedValue,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { colors } from '@/constants/theme';

interface BadgeMedalProps {
  emoji: string;
  earned: boolean;
  /** Metallic gradient, light → deep. */
  tint?: [string, string];
  size?: number;
  /** Stagger glints so a row of medals doesn't flash in unison. */
  delay?: number;
}

function hexagon(cx: number, cy: number, r: number) {
  const b = Skia.PathBuilder.Make();
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 3) * i - Math.PI / 2;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (i === 0) b.moveTo(x, y);
    else b.lineTo(x, y);
  }
  b.close();
  return b.detach();
}

export function BadgeMedal({ emoji, earned, tint = [colors.honeySoft, colors.honey], size = 64, delay = 0 }: BadgeMedalProps) {
  const reduceMotion = useReducedMotion();
  const glint = useSharedValue(-1);

  useEffect(() => {
    if (!earned || reduceMotion) {
      cancelAnimation(glint);
      glint.value = -1;
      return;
    }
    glint.value = withDelay(
      delay,
      withRepeat(withTiming(2, { duration: 2600, easing: Easing.inOut(Easing.quad) }), -1),
    );
    return () => cancelAnimation(glint);
  }, [earned, reduceMotion, delay, glint]);

  const c = size / 2;
  const outer = useMemo(() => hexagon(c, c, c - 1), [c]);
  const inner = useMemo(() => hexagon(c, c, c * 0.78), [c]);

  // Glint: a tilted light band that slides across, clipped to the medal.
  const glintT = useDerivedValue<Transforms3d>(() => [{ translateX: glint.value * size }, { rotate: 0.5 }]);

  const fill: [string, string] = earned ? tint : ['#E6E3DC', '#C9C6BF'];

  return (
    <View style={{ width: size, height: size }}>
      <Canvas style={{ width: size, height: size }}>
        <Path path={outer}>
          <LinearGradient start={vec(0, 0)} end={vec(size, size)} colors={fill} />
        </Path>
        <Path path={inner} color={earned ? 'rgba(255,255,255,0.35)' : 'rgba(255,255,255,0.5)'} />
        <Path path={inner} style="stroke" strokeWidth={1.5} color={earned ? 'rgba(255,255,255,0.8)' : colors.inkMuted}>
          {!earned && <DashPathEffect intervals={[4, 3]} />}
        </Path>
        {earned && (
          <Group clip={outer}>
            <Group transform={glintT} origin={vec(c, c)}>
              <Rect x={-size * 0.6} y={-size} width={size * 0.22} height={size * 3}>
                <LinearGradient
                  start={vec(-size * 0.6, 0)}
                  end={vec(-size * 0.38, 0)}
                  colors={['rgba(255,255,255,0)', 'rgba(255,255,255,0.75)', 'rgba(255,255,255,0)']}
                />
              </Rect>
            </Group>
          </Group>
        )}
      </Canvas>
      <View style={[StyleSheet.absoluteFill, styles.center]}>
        <Text style={{ fontSize: size * 0.36, opacity: earned ? 1 : 0.35 }}>{emoji}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
});

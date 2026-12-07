/**
 * SKIA — Liquid "rescue jar".
 *
 * A glass jar that fills with sloshing liquid to show how much food the
 * community has saved toward this week's goal. Two wave layers scroll at
 * different speeds inside a clip shaped like the jar; bubbles rise through
 * the liquid. When the level changes, the liquid rises with a springy ease.
 *
 * The waves are built once and only *moved* each frame (translate), which is
 * much cheaper than rebuilding a path 60 times a second.
 */
import {
  Canvas,
  Circle,
  Group,
  LinearGradient,
  Path,
  RoundedRect,
  Skia,
  rect,
  rrect,
  vec,
  type Transforms3d,
} from '@shopify/react-native-skia';
import { useEffect, useMemo } from 'react';
import {
  Easing,
  SharedValue,
  useDerivedValue,
  useFrameCallback,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { colors } from '@/constants/theme';

interface RescueJarProps {
  /** 0 – 1 */
  level: number;
  width?: number;
  height?: number;
}

/** A filled sine wave two wavelengths wide, so it can scroll seamlessly. */
function wavePath(wavelength: number, amplitude: number, depth: number) {
  const b = Skia.PathBuilder.Make();
  const half = wavelength / 2;
  b.moveTo(0, 0);
  for (let x = 0; x < wavelength * 3; x += half) {
    const up = (x / half) % 2 === 0;
    b.quadTo(x + half / 2, up ? -amplitude : amplitude, x + half, 0);
  }
  b.lineTo(wavelength * 3, depth);
  b.lineTo(0, depth);
  b.close();
  return b.detach();
}

export function RescueJar({ level, width = 70, height = 92 }: RescueJarProps) {
  const reduceMotion = useReducedMotion();
  const clock = useSharedValue(0);
  const fill = useSharedValue(reduceMotion ? level : 0);

  useEffect(() => {
    fill.value = reduceMotion
      ? level
      : withTiming(Math.max(0, Math.min(1, level)), { duration: 1400, easing: Easing.out(Easing.back(1.4)) });
  }, [level, reduceMotion, fill]);

  const frame = useFrameCallback((info) => {
    'worklet';
    clock.value += (info.timeSincePreviousFrame ?? 16) / 1000;
  }, false);

  useEffect(() => {
    frame.setActive(!reduceMotion);
    return () => frame.setActive(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `frame` is a new object each render
  }, [reduceMotion]);

  // ---- jar geometry ----
  const neckH = height * 0.14;
  const bodyY = neckH + 2;
  const bodyH = height - bodyY - 1;
  const bodyX = 2;
  const bodyW = width - 4;
  const corner = width * 0.24;
  const body = rrect(rect(bodyX, bodyY, bodyW, bodyH), corner, corner);

  const wavelength = bodyW;
  const backWave = useMemo(() => wavePath(wavelength, 3.5, height), [wavelength, height]);
  const frontWave = useMemo(() => wavePath(wavelength * 0.8, 4.5, height), [wavelength, height]);

  // Liquid surface y: empty = bottom of body, full = just under the rim.
  const surface = useDerivedValue(() => bodyY + 6 + (bodyH - 6) * (1 - fill.value));

  const backT = useDerivedValue<Transforms3d>(() => [
    { translateX: -((clock.value * 18) % wavelength) - wavelength * 0.3 },
    { translateY: surface.value - 2 },
  ]);
  const frontT = useDerivedValue<Transforms3d>(() => [
    { translateX: -((clock.value * 30) % (wavelength * 0.8)) },
    { translateY: surface.value + 1 },
  ]);

  return (
    <Canvas style={{ width, height }} accessibilityLabel={`Rescue jar ${Math.round(level * 100)} percent full`}>
      {/* Lid */}
      <RoundedRect x={width * 0.16} y={0} width={width * 0.68} height={neckH} r={4} color={colors.honey} />
      <RoundedRect x={width * 0.16} y={neckH * 0.55} width={width * 0.68} height={neckH * 0.18} r={1} color="#C98B33" />

      {/* Glass */}
      <RoundedRect rect={body} color="rgba(255,255,255,0.75)" />

      {/* Liquid, clipped to the jar */}
      <Group clip={body}>
        <Group transform={backT}>
          <Path path={backWave} color={colors.sage300} opacity={0.9} />
        </Group>
        <Group transform={frontT}>
          <Path path={frontWave}>
            <LinearGradient start={vec(0, 0)} end={vec(0, height * 0.7)} colors={[colors.sage500, colors.sage700]} />
          </Path>
        </Group>
        {[0, 1, 2, 3].map((i) => (
          <Bubble key={i} index={i} clock={clock} surface={surface} x={bodyX + bodyW * (0.22 + i * 0.18)} bottom={bodyY + bodyH} />
        ))}
      </Group>

      {/* Glass outline + shine */}
      <RoundedRect rect={body} style="stroke" strokeWidth={2} color={colors.sage300} />
      <RoundedRect
        x={bodyX + bodyW * 0.14}
        y={bodyY + bodyH * 0.14}
        width={bodyW * 0.1}
        height={bodyH * 0.5}
        r={bodyW * 0.05}
        color="rgba(255,255,255,0.65)"
      />
    </Canvas>
  );
}

function Bubble({
  index,
  clock,
  surface,
  x,
  bottom,
}: {
  index: number;
  clock: SharedValue<number>;
  surface: SharedValue<number>;
  x: number;
  bottom: number;
}) {
  const speed = 0.35 + index * 0.12;
  const offset = index * 0.27;
  // Rise from the bottom to the surface, then start again.
  const cy = useDerivedValue(() => {
    const p = (clock.value * speed + offset) % 1;
    return bottom - 4 - (bottom - 4 - surface.value) * p;
  });
  const cx = useDerivedValue(() => x + Math.sin(clock.value * 3 + index) * 2);
  const opacity = useDerivedValue(() => (bottom - surface.value > 12 ? 0.55 : 0));
  return <Circle cx={cx} cy={cy} r={1.6 + (index % 2)} color={colors.white} opacity={opacity} />;
}

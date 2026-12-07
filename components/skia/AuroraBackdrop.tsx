/**
 * SKIA — GPU shader background ("aurora").
 *
 * A custom SkSL fragment shader runs once per pixel on the GPU: layered sine
 * waves blend sage, honey, and mint into flowing ribbons that fade into the
 * cream page at the bottom. Only one number (time) changes per frame.
 *
 * Plain React Native can't do per-pixel effects like this — this is Skia's
 * RuntimeEffect, the same idea as a shader in a game engine.
 */
import { Canvas, Fill, Shader, Skia } from '@shopify/react-native-skia';
import { useEffect } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { useDerivedValue, useFrameCallback, useReducedMotion, useSharedValue } from 'react-native-reanimated';

import { colors } from '@/constants/theme';

import { DecorativeBackdrop } from './DecorativeBackdrop';

const SKSL = `
uniform float iTime;
uniform float2 iResolution;
uniform half4 cBase;
uniform half4 cA;
uniform half4 cB;
uniform half4 cC;

half4 main(float2 p) {
  float2 uv = p / iResolution;
  float t = iTime;

  // Three ribbons, each a sine wave bent by another sine wave.
  float r1 = sin(uv.x * 2.6 + t * 0.55 + sin(uv.y * 3.1 + t * 0.4) * 1.4);
  float r2 = sin(uv.x * 4.2 - t * 0.45 + cos(uv.y * 2.3 - t * 0.5) * 1.8);
  float r3 = sin((uv.x - uv.y) * 3.4 + t * 0.7);

  float b1 = smoothstep(0.15, 1.0, r1 * 0.5 + 0.5) * (1.0 - uv.y * 0.6);
  float b2 = smoothstep(0.45, 1.0, r2 * 0.5 + 0.5) * (1.0 - uv.y * 0.8);
  float b3 = smoothstep(0.65, 1.0, r3 * 0.5 + 0.5) * (1.0 - uv.y);

  half4 col = cBase;
  col = mix(col, cA, b1 * 0.85);
  col = mix(col, cB, b2 * 0.55);
  col = mix(col, cC, b3 * 0.45);

  // Fade into the page color at the bottom so the header blends in.
  col = mix(col, cBase, smoothstep(0.45, 1.0, uv.y));
  return col;
}`;

// Compiled once, on first draw (not at import time — Skia doesn't exist during web server rendering).
// If it ever fails to compile we fall back to the simpler backdrop.
let compiled: ReturnType<typeof Skia.RuntimeEffect.Make> | undefined;
function getEffect() {
  if (compiled === undefined) compiled = Skia.RuntimeEffect.Make(SKSL);
  return compiled;
}

function toUniform(hex: string): number[] {
  const n = parseInt(hex.replace('#', ''), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255, 1];
}

const PALETTE = {
  cBase: toUniform(colors.cream),
  cA: toUniform(colors.sage100),
  cB: toUniform(colors.honeySoft),
  cC: toUniform(colors.sage300),
};

export function AuroraBackdrop({ height = 260 }: { height?: number }) {
  const { width } = useWindowDimensions();
  const reduceMotion = useReducedMotion();
  const time = useSharedValue(1.5);

  const frame = useFrameCallback((info) => {
    'worklet';
    time.value += (info.timeSincePreviousFrame ?? 16) / 1000;
  }, false);

  useEffect(() => {
    frame.setActive(!reduceMotion);
    return () => frame.setActive(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `frame` is a new object each render
  }, [reduceMotion]);

  const uniforms = useDerivedValue(
    () => ({ iTime: time.value, iResolution: [width, height], ...PALETTE }),
    [width, height],
  );

  const effect = getEffect();
  if (!effect) return <DecorativeBackdrop height={height} />;

  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { height }]}>
      <Canvas style={{ width, height }}>
        <Fill>
          <Shader source={effect} uniforms={uniforms} />
        </Fill>
      </Canvas>
    </View>
  );
}

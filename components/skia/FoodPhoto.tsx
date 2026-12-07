/**
 * SKIA — Food photo with live effects.
 *
 * Draws the listing photo with Skia instead of <Image> so we can filter it:
 *   • Fully reserved → grayscale (color matrix) + soft blur + faded
 *   • As pickup time runs out, a warm shade creeps up from the bottom
 */
import { Blur, Canvas, ColorMatrix, Image, LinearGradient, Rect, useImage, vec } from '@shopify/react-native-skia';
import { View } from 'react-native';

import { colors } from '@/constants/theme';

interface FoodPhotoProps {
  uri: string;
  width: number;
  height: number;
  soldOut: boolean;
  /** Hours until the listing expires — drives the "time running out" shade. */
  expiresInHours: number;
}

// Luminance weights → every channel gets the same gray value.
const GRAYSCALE = [
  0.2126, 0.7152, 0.0722, 0, 0,
  0.2126, 0.7152, 0.0722, 0, 0,
  0.2126, 0.7152, 0.0722, 0, 0,
  0, 0, 0, 1, 0,
];

export function FoodPhoto({ uri, width, height, soldOut, expiresInHours }: FoodPhotoProps) {
  const image = useImage(uri);

  // 0 with a day or more left → up to 0.45 in the final hour.
  const shade = soldOut ? 0 : Math.max(0, Math.min(0.45, (1 - expiresInHours / 24) * 0.45));

  return (
    <View style={{ width, height, backgroundColor: colors.creamDeep }}>
      <Canvas style={{ width, height }}>
        {image && (
          <Image image={image} x={0} y={0} width={width} height={height} fit="cover">
            {soldOut && <ColorMatrix matrix={GRAYSCALE} />}
            {soldOut && <Blur blur={2.5} />}
          </Image>
        )}

        {shade > 0 && (
          <Rect x={0} y={0} width={width} height={height}>
            <LinearGradient
              start={vec(0, height * 0.35)}
              end={vec(0, height)}
              colors={['rgba(210,105,75,0)', `rgba(150,60,30,${shade.toFixed(2)})`]}
            />
          </Rect>
        )}

        {soldOut && <Rect x={0} y={0} width={width} height={height} color="rgba(250,246,238,0.35)" />}
      </Canvas>
    </View>
  );
}

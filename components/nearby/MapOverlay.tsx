import { BlurMask, Canvas, Circle, DashPathEffect, Group, RoundedRect, SweepGradient, vec, type Transforms3d } from '@shopify/react-native-skia';
import { useIsFocused } from 'expo-router';
import { useCallback, useEffect } from 'react';
import { AppState } from 'react-native';
import { useDerivedValue, useFrameCallback, useReducedMotion, useSharedValue, type FrameInfo } from 'react-native-reanimated';

import { CATEGORY_COLORS } from '@/components/discover/occupancy';
import { colors } from '@/constants/theme';
import type { Coordinate, FoodListing } from '@/types/food';
import { PRIVACY_RADIUS_MI, projectCoordinate, radiusInPixels, type MapBounds, type MapPoint } from './mapGeometry';

export interface MapOverlayProps {
  markers: { listing: FoodListing; id: string; point: MapPoint }[];
  center: Coordinate;
  bounds: MapBounds;
  radiusMiles: number;
  selectedId: string | null;
  isUserLocation: boolean;
  width: number;
  height: number;
}

export function MapOverlay({ markers, center, bounds, radiusMiles, selectedId, isUserLocation, width, height }: MapOverlayProps) {
  const reducedMotion = useReducedMotion();
  const focused = useIsFocused();
  const clock = useSharedValue(0);
  const tick = useCallback((info: FrameInfo) => {
    'worklet';
    clock.value += (info.timeSincePreviousFrame ?? 16) / 1000;
  }, [clock]);
  const frame = useFrameCallback(tick, false);
  useEffect(() => {
    const update = () => frame.setActive(focused && !reducedMotion && AppState.currentState === 'active');
    update();
    const subscription = AppState.addEventListener('change', update);
    return () => { subscription.remove(); frame.setActive(false); };
  }, [frame, focused, reducedMotion]);

  const sweep = useDerivedValue<Transforms3d>(() => [{ rotate: clock.value * 0.9 }]);
  const dash = useDerivedValue(() => -clock.value * 16);
  const pulseR = useDerivedValue(() => reducedMotion ? 10 : 10 + ((clock.value * 0.8) % 1) * 22);
  const pulseOpacity = useDerivedValue(() => reducedMotion ? 0 : 0.45 * (1 - ((clock.value * 0.8) % 1)));
  const origin = projectCoordinate(center, bounds, width, height);
  const ring = radiusInPixels(center, radiusMiles, bounds, width);
  const zoneRadius = Math.min(46, Math.max(12, radiusInPixels(center, PRIVACY_RADIUS_MI, bounds, width)));
  const originColor = isUserLocation ? colors.sky : colors.sage600;

  return (
    <Canvas style={{ width, height }}>
      {/* Reserve the bottom 30pt for Google's logo and attribution. */}
      <Group clip={{ x: 0, y: 0, width, height: height - 30 }}>
        <Circle cx={origin.x} cy={origin.y} r={ring} color="rgba(107,143,113,0.08)" />
        <Circle cx={origin.x} cy={origin.y} r={ring}>
          <SweepGradient c={vec(origin.x, origin.y)} origin={vec(origin.x, origin.y)} transform={sweep}
            colors={['rgba(107,143,113,0)', 'rgba(107,143,113,0)', 'rgba(107,143,113,0.25)']}
            positions={[0, 0.78, 1]} />
        </Circle>
        <Circle cx={origin.x} cy={origin.y} r={ring} style="stroke" strokeWidth={2} color={colors.sage600}>
          <DashPathEffect intervals={[10, 7]} phase={dash} />
        </Circle>
        {markers.filter(({ point }) => point.x > -50 && point.x < width + 50 && point.y > -50 && point.y < height + 50)
          .sort((a, b) => Number(a.id === selectedId) - Number(b.id === selectedId))
          .map(({ listing, id, point }) => {
            const color = CATEGORY_COLORS[listing.category];
            const selected = id === selectedId;
            const size = selected ? 9 : 6.5;
            return (
              <Group key={id} opacity={listing.distanceMiles <= radiusMiles ? 1 : 0.22}>
                <Circle cx={point.x} cy={point.y} r={zoneRadius} color={color} opacity={0.32}>
                  <BlurMask blur={10} style="normal" />
                </Circle>
                {selected && <Circle cx={point.x} cy={point.y} r={18} style="stroke" strokeWidth={3} color={colors.ink} />}
                {listing.donor.type === 'business' ? (
                  <>
                    <RoundedRect x={point.x - size - 2.5} y={point.y - size - 2.5} width={(size + 2.5) * 2} height={(size + 2.5) * 2} r={5} color={colors.white} />
                    <RoundedRect x={point.x - size} y={point.y - size} width={size * 2} height={size * 2} r={3.5} color={color} />
                  </>
                ) : (
                  <>
                    <Circle cx={point.x} cy={point.y} r={size + 2.5} color={colors.white} />
                    <Circle cx={point.x} cy={point.y} r={size} color={color} />
                  </>
                )}
              </Group>
            );
          })}
        <Circle cx={origin.x} cy={origin.y} r={pulseR} color={originColor} opacity={pulseOpacity} />
        <Circle cx={origin.x} cy={origin.y} r={10} color={colors.white} />
        <Circle cx={origin.x} cy={origin.y} r={6.5} color={originColor} />
      </Group>
    </Canvas>
  );
}

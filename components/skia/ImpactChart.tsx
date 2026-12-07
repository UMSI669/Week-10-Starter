/**
 * SKIA — Community impact chart.
 *
 * A smooth area chart of pounds of food rescued per day. The line draws
 * itself in on mount, the gradient fill fades up underneath, and tapping
 * anywhere on the chart selects the nearest day.
 */
import { Canvas, Circle, Line, LinearGradient, Path, Skia, vec } from '@shopify/react-native-skia';
import { useEffect, useMemo, useState } from 'react';
import { GestureResponderEvent, LayoutChangeEvent, Pressable, StyleSheet, Text, View } from 'react-native';
import { Easing, useDerivedValue, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';

import { colors } from '@/constants/theme';

interface ImpactChartProps {
  values: number[];
  labels: string[];
  unit?: string;
  height?: number;
}

const PAD_X = 14;
const PAD_TOP = 16;
const PAD_BOTTOM = 10;

export function ImpactChart({ values, labels, unit = 'lb', height = 150 }: ImpactChartProps) {
  const reduceMotion = useReducedMotion();
  const [width, setWidth] = useState(0);
  const [selected, setSelected] = useState(values.length - 1);
  const draw = useSharedValue(reduceMotion ? 1 : 0);

  useEffect(() => {
    if (width === 0) return;
    draw.value = reduceMotion ? 1 : withTiming(1, { duration: 1200, easing: Easing.out(Easing.cubic) });
  }, [width, reduceMotion, draw]);

  const max = Math.max(...values, 1);
  const points = useMemo(() => {
    const innerW = Math.max(1, width - PAD_X * 2);
    const innerH = height - PAD_TOP - PAD_BOTTOM;
    const step = values.length > 1 ? innerW / (values.length - 1) : 0;
    return values.map((v, i) => ({ x: PAD_X + i * step, y: PAD_TOP + innerH * (1 - v / max) }));
  }, [values, width, height, max]);

  const { line, area } = useMemo(() => {
    // SkPath is immutable in Skia 2.x — paths are assembled with a PathBuilder, then built.
    const b = Skia.PathBuilder.Make();
    if (points.length === 0) {
      const empty = b.build();
      return { line: empty, area: empty };
    }
    b.moveTo(points[0].x, points[0].y);
    // Smooth curve: horizontal control points halfway between neighbors.
    for (let i = 1; i < points.length; i++) {
      const p0 = points[i - 1];
      const p1 = points[i];
      const mx = (p0.x + p1.x) / 2;
      b.cubicTo(mx, p0.y, mx, p1.y, p1.x, p1.y);
    }
    const lineOnly = b.build(); // build() keeps the builder, so we can extend it into the area shape
    b.lineTo(points[points.length - 1].x, height);
    b.lineTo(points[0].x, height);
    b.close();
    return { line: lineOnly, area: b.detach() };
  }, [points, height]);

  const fillOpacity = useDerivedValue(() => draw.value);

  const onLayout = (e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width);
  const onPress = (e: GestureResponderEvent) => {
    if (points.length === 0) return;
    const x = e.nativeEvent.locationX;
    let best = 0;
    points.forEach((p, i) => {
      if (Math.abs(p.x - x) < Math.abs(points[best].x - x)) best = i;
    });
    setSelected(best);
  };

  const sel = points[selected];
  const total = values.reduce((s, v) => s + v, 0);

  return (
    <View>
      <View style={styles.summary}>
        <View>
          <Text style={styles.big}>
            {total} {unit}
          </Text>
          <Text style={styles.caption}>rescued this week</Text>
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <Text style={styles.selValue}>
            {values[selected]} {unit}
          </Text>
          <Text style={styles.caption}>{labels[selected]}</Text>
        </View>
      </View>

      <Pressable
        onPress={onPress}
        onLayout={onLayout}
        style={{ height }}
        accessibilityRole="adjustable"
        accessibilityLabel={`Food rescued per day. ${labels[selected]}: ${values[selected]} ${unit}`}>
        {width > 0 && (
          <Canvas style={{ width, height }}>
            <Path path={area} opacity={fillOpacity}>
              <LinearGradient
                start={vec(0, PAD_TOP)}
                end={vec(0, height)}
                colors={['rgba(107,143,113,0.45)', 'rgba(107,143,113,0.02)']}
              />
            </Path>
            <Path path={line} style="stroke" strokeWidth={3} strokeCap="round" color={colors.sage600} start={0} end={draw} />
            {sel && (
              <>
                <Line p1={vec(sel.x, PAD_TOP - 6)} p2={vec(sel.x, height)} color={colors.sage300} strokeWidth={1} />
                <Circle cx={sel.x} cy={sel.y} r={8} color={colors.white} />
                <Circle cx={sel.x} cy={sel.y} r={5} color={colors.terracotta} />
              </>
            )}
          </Canvas>
        )}
      </Pressable>

      <View style={styles.labels}>
        {labels.map((l, i) => (
          <Text key={l} style={[styles.dayLabel, i === selected && { color: colors.sage700, fontWeight: '800' }]}>
            {l}
          </Text>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  summary: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 8 },
  big: { fontSize: 26, fontWeight: '800', color: colors.sage700 },
  selValue: { fontSize: 18, fontWeight: '800', color: colors.terracotta },
  caption: { fontSize: 13, fontWeight: '500', color: colors.inkMuted },
  labels: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: PAD_X - 6, marginTop: 4 },
  dayLabel: { width: 32, textAlign: 'center', fontSize: 12, fontWeight: '600', color: colors.inkMuted },
});

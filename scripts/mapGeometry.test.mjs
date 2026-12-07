import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DEFAULT_CENTER, distanceMiles, hitTest, isCoordinate, mercatorY,
  projectCoordinate, radiusInPixels, regionBounds, regionForRadius,
} from '../components/nearby/mapGeometry.ts';

const close = (actual, expected, tolerance = 1e-5) => assert.ok(Math.abs(actual - expected) < tolerance, `${actual} ≠ ${expected}`);

test('distance uses coordinates, is symmetric, and handles the date line', () => {
  close(distanceMiles(DEFAULT_CENTER, DEFAULT_CENTER), 0);
  close(distanceMiles({ latitude: 0, longitude: 0 }, { latitude: 1, longitude: 0 }), 69.0934, 0.001);
  const other = { latitude: 42.265, longitude: -83.732 };
  close(distanceMiles(DEFAULT_CENTER, other), distanceMiles(other, DEFAULT_CENTER));
  close(distanceMiles({ latitude: 0, longitude: 179.9 }, { latitude: 0, longitude: -179.9 }), 13.8187, 0.001);
});

test('every radius and screen aspect ratio fits the ring and centers the search origin', () => {
  for (const radius of [1, 3, 5, 10]) {
    for (const [width, height] of [[358, 376], [768, 380], [280, 294]]) {
      const bounds = regionBounds(regionForRadius(DEFAULT_CENTER, radius, width, height));
      const point = projectCoordinate(DEFAULT_CENTER, bounds, width, height);
      close(point.x, width / 2);
      close(point.y, height / 2);
      close(radiusInPixels(DEFAULT_CENTER, radius, bounds, width), Math.min(width, height) * 0.38);
    }
  }
});

test('projection uses Mercator latitude, and pan moves origin and markers together', () => {
  const bounds = regionBounds(regionForRadius(DEFAULT_CENTER, 3, 358, 376));
  const marker = { latitude: 42.294, longitude: -83.759 };
  const before = projectCoordinate(marker, bounds, 358, 376);
  const shifted = { ...bounds, east: bounds.east + 0.01, west: bounds.west + 0.01 };
  const after = projectCoordinate(marker, shifted, 358, 376);
  const originBefore = projectCoordinate(DEFAULT_CENTER, bounds, 358, 376);
  const originAfter = projectCoordinate(DEFAULT_CENTER, shifted, 358, 376);
  assert.ok(after.x < before.x);
  close(after.x - before.x, originAfter.x - originBefore.x);
  close(after.y, before.y);
  assert.ok(mercatorY(60) < mercatorY(0));
});

test('zoom changes marker offsets and radius by the same scale', () => {
  const marker = { latitude: 42.294, longitude: -83.759 };
  const a = regionBounds(regionForRadius(DEFAULT_CENTER, 1, 358, 376));
  const b = regionBounds(regionForRadius(DEFAULT_CENTER, 3, 358, 376));
  const pa = projectCoordinate(marker, a, 358, 376);
  const pb = projectCoordinate(marker, b, 358, 376);
  close((pa.x - 179) / (pb.x - 179), 3);
  close(radiusInPixels(DEFAULT_CENTER, 1, a, 358) / radiusInPixels(DEFAULT_CENTER, 1, b, 358), 3);
});

test('projection handles a viewport crossing the date line', () => {
  const point = projectCoordinate({ latitude: 0, longitude: -179 }, { west: 178, east: -178, north: 2, south: -2 }, 400, 400);
  close(point.x, 300);
  close(point.y, 200);
  const android = regionBounds({ latitude: 0, longitude: 180, latitudeDelta: 4, longitudeDelta: -356 });
  close(projectCoordinate({ latitude: 0, longitude: -179 }, android, 400, 400).x, 300);
});

test('hit testing includes overlapping pickups, ignores misses, and orders by distance', () => {
  const points = [{ id: 'a', point: { x: 10, y: 10 } }, { id: 'b', point: { x: 14, y: 10 } }, { id: 'far', point: { x: 100, y: 100 } }];
  assert.deepEqual(hitTest(points, { x: 14, y: 10 }).map((hit) => hit.id), ['b', 'a']);
  assert.deepEqual(hitTest(points, { x: 200, y: 200 }), []);
});

test('invalid locations are rejected and pole projections stay finite', () => {
  for (const invalid of [undefined, { latitude: NaN, longitude: 0 }, { latitude: 91, longitude: 0 }, { latitude: 0, longitude: Infinity }]) assert.equal(isCoordinate(invalid), false);
  assert.equal(isCoordinate(DEFAULT_CENTER), true);
  assert.ok(Number.isFinite(mercatorY(90)));
  assert.ok(Number.isFinite(mercatorY(-90)));
});

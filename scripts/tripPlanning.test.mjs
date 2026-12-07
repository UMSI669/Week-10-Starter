import assert from 'node:assert/strict';
import test from 'node:test';
import { buildPickupTrip, coordinateQuery, homeCoordinate, homeQueryError, suggestStopOrder, tripDistance } from '../components/nearby/tripPlanning.ts';

const home = { latitude: 42.287, longitude: -83.748 };
const stops = Array.from({ length: 18 }, (_, index) => ({
  id: `pickup-${index}`, title: `Pickup ${index}`,
  publicCoordinate: { latitude: 42.265 + index * 0.002, longitude: -83.732 - (index % 5) * 0.003 },
}));

test('round-trip origin and destination are home, with selected pickup as waypoint', () => {
  const [section] = buildPickupTrip('  123 Main St, Ann Arbor MI  ', stops.slice(0, 1), 'driving');
  const url = new URL(section.url);
  assert.equal(url.origin, 'https://www.google.com');
  assert.equal(url.searchParams.get('api'), '1');
  assert.equal(url.searchParams.get('origin'), '123 Main St, Ann Arbor MI');
  assert.equal(url.searchParams.get('destination'), '123 Main St, Ann Arbor MI');
  assert.equal(url.searchParams.get('waypoints'), coordinateQuery(stops[0].publicCoordinate));
  assert.equal(url.searchParams.get('dir_action'), 'navigate');
});

test('travel mode and chosen order survive URL encoding', () => {
  for (const mode of ['driving', 'walking', 'bicycling']) {
    const [section] = buildPickupTrip('家 & Home #1, Ann Arbor', [stops[2], stops[0], stops[1]], mode);
    const query = new URL(section.url).searchParams;
    assert.equal(query.get('origin'), '家 & Home #1, Ann Arbor');
    assert.equal(query.get('travelmode'), mode);
    assert.deepEqual(query.get('waypoints').split('|'), [stops[2], stops[0], stops[1]].map((stop) => coordinateQuery(stop.publicCoordinate)));
  }
});

test('long trips preserve every pickup, section continuity, and the final return home', () => {
  for (let count = 1; count <= stops.length; count++) {
    const selected = stops.slice(0, count);
    const sections = buildPickupTrip(coordinateQuery(home), selected, 'driving');
    assert.deepEqual(sections.flatMap((section) => section.stopIds), selected.map((stop) => stop.id));
    const params = sections.map((section) => new URL(section.url).searchParams);
    assert.equal(params[0].get('origin'), coordinateQuery(home));
    assert.equal(params.at(-1).get('destination'), coordinateQuery(home));
    for (let index = 0; index < params.length; index++) {
      const waypoints = params[index].get('waypoints')?.split('|') ?? [];
      assert.ok(waypoints.length <= 3);
      assert.ok(sections[index].url.length <= 2048);
      if (index) assert.equal(params[index].get('origin'), params[index - 1].get('destination'));
    }
  }
});

test('four pickups become a complete first section and a separate return-home section', () => {
  const sections = buildPickupTrip(coordinateQuery(home), stops.slice(0, 4), 'walking');
  assert.equal(sections.length, 2);
  assert.deepEqual(sections[0].stopIds, stops.slice(0, 4).map((stop) => stop.id));
  const back = new URL(sections[1].url).searchParams;
  assert.equal(back.get('origin'), coordinateQuery(stops[3].publicCoordinate));
  assert.equal(back.get('destination'), coordinateQuery(home));
  assert.equal(back.has('waypoints'), false);
});

test('missing home, missing stops, duplicate stops, bad locations, and bad modes are rejected', () => {
  assert.throws(() => buildPickupTrip('', [stops[0]], 'driving'), /home/);
  assert.throws(() => buildPickupTrip('Ann Arbor', [], 'driving'), /pickup/);
  assert.throws(() => buildPickupTrip('Ann Arbor', [stops[0], stops[0]], 'driving'), /once/);
  assert.throws(() => buildPickupTrip('Ann Arbor', [{ ...stops[0], publicCoordinate: { latitude: 91, longitude: 0 } }], 'driving'), /valid/);
  assert.throws(() => buildPickupTrip('Ann Arbor', [stops[0]], 'transit'), /mode/);
});

test('home validation accepts addresses and valid coordinates, rejects invalid numeric coordinates', () => {
  assert.equal(homeQueryError('42.287, -83.748'), null);
  assert.deepEqual(homeCoordinate('42.287, -83.748'), home);
  assert.equal(homeCoordinate('Ann Arbor MI'), null);
  assert.equal(homeQueryError('Ann Arbor MI'), null);
  for (const value of ['91,0', '0,-181', '0,0.0.0', 'ab', 'home\naddress']) assert.ok(homeQueryError(value));
});

test('very long encoded addresses never generate an over-limit navigation URL', () => {
  assert.throws(() => buildPickupTrip('家'.repeat(200), [stops[0]], 'driving'), /too long/);
});

test('distance-based ordering is deterministic, preserves stops, and never lengthens the circuit', () => {
  const selected = [stops[14], stops[0], stops[12], stops[3], stops[8], stops[17]];
  const ids = suggestStopOrder(home, selected);
  assert.deepEqual(ids, suggestStopOrder(home, selected));
  assert.deepEqual([...ids].sort(), selected.map((stop) => stop.id).sort());
  const reordered = ids.map((id) => selected.find((stop) => stop.id === id));
  assert.ok(tripDistance(home, reordered) <= tripDistance(home, selected) + 1e-8);
  assert.deepEqual(suggestStopOrder(home, []), []);
  assert.deepEqual(suggestStopOrder(home, [stops[0]]), [stops[0].id]);
});

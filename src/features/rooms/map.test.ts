import assert from 'node:assert/strict';
import { test } from 'node:test';

import { initialCamera, mapRooms } from './map';
import { cityCenter, roundCoordinate } from './publish/cities';
import type { Room } from './schemas';

const room = (id: string, approxLocation: Room['approxLocation']) =>
  ({ id, approxLocation, city: 'Lisboa' }) as Room;

test('só quartos com GPS entram no mapa', () => {
  const gps = room('a', { lat: roundCoordinate(38.73712), lng: roundCoordinate(-9.14567) });
  const rooms = [
    gps,
    room('b', cityCenter('Lisboa')),
    room('c', cityCenter('Narnia')),
    room('d', null),
  ];
  assert.deepEqual(
    mapRooms(rooms).map((r) => r.id),
    ['a'],
  );
});

test('câmara: quarto escolhido, meio dos quartos ou Lisboa', () => {
  const a = mapRooms([room('a', { lat: 38.737, lng: -9.145 })]);
  const b = mapRooms([
    room('a', { lat: 38.737, lng: -9.145 }),
    room('b', { lat: 38.747, lng: -9.135 }),
  ]);
  assert.deepEqual(initialCamera(b, 'b'), {
    coordinates: { latitude: 38.747, longitude: -9.135 },
    zoom: 14,
  });
  const mid = initialCamera(b);
  assert.ok(Math.abs(mid.coordinates.latitude - 38.742) < 1e-9);
  assert.equal(mid.zoom, 13);
  assert.equal(initialCamera([]).zoom, 11);
  assert.equal(initialCamera(a).coordinates.latitude, 38.737);
  const country = mapRooms([
    room('a', { lat: 38.737, lng: -9.145 }),
    room('p', { lat: 41.158, lng: -8.629 }),
  ]);
  assert.equal(initialCamera(country).coordinates.latitude, 38.737);
});

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { photoSource } from '@/features/rooms/format';
import { avatarUrl } from '@/features/users/avatar-url';

import { storagePathFromUrl, storagePaths } from './storage-paths';

const storageUrl = (path: string) =>
  `https://firebasestorage.googleapis.com/v0/b/agyliza-app.firebasestorage.app/o/${encodeURIComponent(path)}?alt=media&token=t`;

test('caminhos iguais aos de storage.rules', () => {
  const id = 'a'.repeat(32);
  const room = storagePaths.roomPhoto('uid1', id);
  assert.equal(room.full, `rooms/uid1/${id}-full.jpg`);
  assert.equal(room.thumb, `rooms/uid1/${id}-thumb.jpg`);
  assert.match(room.full.split('/').pop() ?? '', /^[a-f0-9]{32}-(full|thumb)[.]jpg$/);
  assert.equal(storagePaths.avatar('uid1', id), `avatars/uid1/${id}.jpg`);
});

test('caminho a partir do URL de download', () => {
  assert.equal(storagePathFromUrl(storageUrl('rooms/u/x-full.jpg')), 'rooms/u/x-full.jpg');
  assert.equal(storagePathFromUrl('https://res.cloudinary.com/d/image/upload/x'), null);
  assert.equal(storagePathFromUrl('não é url'), null);
});

test('photoSource: Storage usa a miniatura nos cartões e a grande no detalhe', () => {
  const photo = {
    publicId: null,
    url: storageUrl('rooms/u/x-full.jpg'),
    thumbUrl: storageUrl('rooms/u/x-thumb.jpg'),
  };
  assert.equal(photoSource(photo, 'thumb'), photo.thumbUrl);
  assert.equal(photoSource(photo, 'full'), photo.url);
});

test('photoSource: fotos antigas continuam a funcionar', () => {
  const seed = { publicId: null, url: 'https://images.unsplash.com/p1', thumbUrl: null };
  assert.equal(photoSource(seed, 'thumb'), seed.url);
  const cloudinary = { publicId: 'rooms/abc', url: 'https://res.cloudinary.com/x', thumbUrl: null };
  assert.match(
    photoSource(cloudinary, 'thumb') ?? '',
    /res\.cloudinary\.com\/.*w_400,h_300.*\/rooms\/abc$/,
  );
  assert.equal(photoSource(undefined), null);
});

test('avatarUrl: Storage, Cloudinary e foto da conta Google', () => {
  const url = storageUrl('avatars/u/a.jpg');
  assert.equal(avatarUrl({ publicId: null, url }), url);
  assert.match(avatarUrl({ publicId: 'av/1', url: 'https://x.pt' }) ?? '', /w_200,h_200/);
  assert.equal(
    avatarUrl(null, 'https://lh3.googleusercontent.com/a'),
    'https://lh3.googleusercontent.com/a',
  );
  assert.equal(avatarUrl(undefined, undefined), null);
});

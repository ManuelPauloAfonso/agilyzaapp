import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

import { photoPaths, removedPaths } from './storage-cleanup';

const url = (path: string) =>
  `https://firebasestorage.googleapis.com/v0/b/agyliza-app.firebasestorage.app/o/${encodeURIComponent(path)}?alt=media&token=t`;

test('caminhos das fotos do Storage; Cloudinary e seed ignorados', () => {
  const paths = photoPaths([
    { publicId: null, url: url('rooms/u1/a-full.jpg'), thumbUrl: url('rooms/u1/a-thumb.jpg') },
    { publicId: 'old/x', url: 'https://res.cloudinary.com/demo/image/upload/x.jpg' },
    'https://images.unsplash.com/photo-1',
  ]);
  assert.deepEqual([...paths], ['rooms/u1/a-full.jpg', 'rooms/u1/a-thumb.jpg']);
  assert.equal(photoPaths(undefined).size, 0);
});

test('só apaga as fotos que saíram', () => {
  const before = photoPaths([
    { url: url('rooms/u1/a-full.jpg'), thumbUrl: url('rooms/u1/a-thumb.jpg') },
    { url: url('rooms/u1/b-full.jpg'), thumbUrl: url('rooms/u1/b-thumb.jpg') },
  ]);
  const after = photoPaths([
    { url: url('rooms/u1/b-full.jpg'), thumbUrl: url('rooms/u1/b-thumb.jpg') },
  ]);
  assert.deepEqual(removedPaths(before, after), ['rooms/u1/a-full.jpg', 'rooms/u1/a-thumb.jpg']);
  assert.deepEqual(removedPaths(before, new Set()).length, 4);
});

test('storage-paths.ts igual ao da app', () => {
  assert.equal(
    readFileSync(join(__dirname, '..', 'src', 'storage-paths.ts'), 'utf8'),
    readFileSync(join(__dirname, '..', '..', 'src', 'lib', 'storage-paths.ts'), 'utf8'),
  );
});

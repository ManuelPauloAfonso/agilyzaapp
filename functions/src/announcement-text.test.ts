import assert from 'node:assert/strict';
import { test } from 'node:test';

import { announcementEntry, announcementMessage, parseAnnouncement } from './announcement-text';

test('lê o aviso e as mudanças de linha escritas à mão', () => {
  assert.deepEqual(parseAnnouncement({ title: ' Olá ', body: 'Um\\n\\nDois' }), {
    title: 'Olá',
    body: 'Um\n\nDois',
  });
  assert.deepEqual(parseAnnouncement({ title: 'T', body: 'B', onlyEmail: 'Ana@X.pt ' }), {
    title: 'T',
    body: 'B',
    onlyEmail: 'ana@x.pt',
  });
});

test('um engano nunca vira um envio para todos', () => {
  for (const data of [
    { title: 'T', body: 'B', onlyemail: 'a@x.pt' },
    { title: 'T', body: 'B', onlyEmail: '' },
    { title: 'T', body: 'B', onlyEmail: null },
    { title: 'T' },
    { title: 'T', body: 5 },
    { title: 'x'.repeat(121), body: 'B' },
  ]) {
    assert.ok('error' in parseAnnouncement(data), JSON.stringify(data).slice(0, 60));
  }
});

test('a push é cortada, abre o aviso, e o texto completo fica na app', () => {
  const body = 'palavra '.repeat(100).trim();
  const message = announcementMessage('a1', { title: 'T', body });
  assert.equal(message.notification.body.length <= 180, true);
  assert.deepEqual(message.data, { type: 'announcement', url: '/notifications?open=a1' });
  assert.deepEqual(announcementEntry({ title: 'T', body }), {
    title: 'T',
    body,
    path: '',
    type: 'announcement',
    read: false,
  });
});

test('aviso com versão em inglês', () => {
  const texts = { title: 'Olá', body: 'Novidades', titleEn: 'Hi', bodyEn: 'News' };
  const announcement = parseAnnouncement(texts);
  assert.ok(!('error' in announcement));
  assert.equal(announcementEntry(announcement, 'en').title, 'Hi');
  assert.equal(announcementEntry(announcement, 'en').body, 'News');
  assert.equal(announcementEntry(announcement, 'pt').title, 'Olá');
  assert.equal(announcementEntry({ title: 'Olá', body: 'Novidades' }, 'en').title, 'Olá');
  // Só metade da tradução seria uma mistura de línguas.
  assert.ok('error' in parseAnnouncement({ title: 'Olá', body: 'Novidades', titleEn: 'Hi' }));
});

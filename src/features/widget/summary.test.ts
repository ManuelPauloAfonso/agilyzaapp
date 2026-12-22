import assert from 'node:assert/strict';
import { test } from 'node:test';

import { GUEST_SUMMARY, sameSummary, widgetSummary } from './summary';

const bookings = [
  { status: 'pending' },
  { status: 'accepted' },
  { status: 'declined' },
  { status: 'pending' },
];

test('sem sessão ou sem perfil: convidado', () => {
  const base = { receivedRequests: bookings, myBookings: bookings, unreadConversations: 3 };
  assert.deepEqual(
    widgetSummary({ ...base, signedIn: false, accountType: 'landlord' }),
    GUEST_SUMMARY,
  );
  assert.deepEqual(widgetSummary({ ...base, signedIn: true, accountType: null }), GUEST_SUMMARY);
});

test('senhorio: pedidos pendentes; estudante: pendentes ou aceites', () => {
  const base = {
    signedIn: true,
    receivedRequests: bookings,
    myBookings: bookings,
    unreadConversations: 2,
  };
  assert.deepEqual(widgetSummary({ ...base, accountType: 'landlord' }), {
    role: 'landlord',
    pending: 2,
    unread: 2,
  });
  assert.deepEqual(widgetSummary({ ...base, accountType: 'student' }), {
    role: 'student',
    pending: 3,
    unread: 2,
  });
});

test('compara resumos', () => {
  assert.ok(sameSummary(GUEST_SUMMARY, { role: 'guest', pending: 0, unread: 0 }));
  assert.equal(sameSummary(GUEST_SUMMARY, { role: 'guest', pending: 1, unread: 0 }), false);
});

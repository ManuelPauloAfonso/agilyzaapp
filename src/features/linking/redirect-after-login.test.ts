import assert from 'node:assert/strict';
import { beforeEach, describe, test } from 'node:test';

import { redirectSystemPath } from '@/app/+native-intent';
import { useAuthStore } from '@/features/auth/store';

import { settleIncomingLink, useDeepLinkStore } from './store';

/**
 * Fluxo completo sem React: o link chega pelo `+native-intent`, a sessão fica
 * conhecida (`settleIncomingLink`, chamado pelo `useDeepLinkAuth`) e o
 * destino fica como ação pendente para o `AuthFlowHandler` abrir depois do login.
 */
describe('redirecionamento depois do login', () => {
  beforeEach(() => {
    useDeepLinkStore.setState({ incoming: null });
    useAuthStore.setState({ pendingAction: null });
  });

  const open = (path: string) => redirectSystemPath({ path, initial: true });

  test('chat sem sessão: guarda o destino para depois do login', () => {
    assert.equal(open('https://agilyza.pt/app/chat/room1_uid2'), '/conversations/room1_uid2');
    settleIncomingLink(false);
    assert.deepEqual(useAuthStore.getState().pendingAction, {
      pathname: '/conversations/room1_uid2',
    });
    assert.equal(useDeepLinkStore.getState().incoming, null);
  });

  test('reserva sem sessão (app já aberta, esquema próprio)', () => {
    assert.equal(
      redirectSystemPath({ path: 'agilyza://app/reserva/b1', initial: false }),
      '/reservation/b1',
    );
    settleIncomingLink(false);
    assert.deepEqual(useAuthStore.getState().pendingAction, { pathname: '/reservation/b1' });
  });

  test('chat com sessão: abre logo, sem ação pendente', () => {
    open('https://agilyza.pt/app/chat/c1');
    settleIncomingLink(true);
    assert.equal(useAuthStore.getState().pendingAction, null);
  });

  test('quarto sem sessão: abre sem pedir login', () => {
    assert.equal(open('https://agilyza.pt/app/quarto/q1'), '/room/q1');
    assert.equal(useDeepLinkStore.getState().incoming, null);
    settleIncomingLink(false);
    assert.equal(useAuthStore.getState().pendingAction, null);
  });

  test('ação de email sem sessão: abre sem pedir login', () => {
    open('https://agilyza.pt/app/auth/acao?mode=verifyEmail&oobCode=x');
    settleIncomingLink(false);
    assert.equal(useAuthStore.getState().pendingAction, null);
  });

  test('links que não são /app seguem como estão', () => {
    assert.equal(open('agyliza://room/abc'), 'agyliza://room/abc');
    assert.equal(open('/conversations/abc'), '/conversations/abc');
  });
});

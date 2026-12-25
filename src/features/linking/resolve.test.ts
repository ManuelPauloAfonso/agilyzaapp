import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { appUrl, deepLinkStep, NOT_FOUND_HREF, resolveAppLink } from './resolve';

describe('resolveAppLink', () => {
  test('Universal Link de quarto é público', () => {
    assert.deepEqual(resolveAppLink('https://agilyza.pt/app/quarto/abc123'), {
      href: '/room/abc123',
      requiresAuth: false,
    });
  });

  test('esquema próprio com o mesmo caminho', () => {
    assert.deepEqual(resolveAppLink('agilyza://app/quarto/abc123'), {
      href: '/room/abc123',
      requiresAuth: false,
    });
    assert.equal(resolveAppLink('agilyza:///app/quarto/abc123')?.href, '/room/abc123');
  });

  test('esquemas antigos com /app também funcionam', () => {
    assert.equal(resolveAppLink('agyliza://app/chat/c1')?.href, '/conversations/c1');
    assert.equal(resolveAppLink('agylizaapp://app/chat/c1')?.href, '/conversations/c1');
  });

  test('casa e residentes exigem conta', () => {
    assert.deepEqual(resolveAppLink('/app/casa'), { href: '/my-home', requiresAuth: true });
    assert.equal(resolveAppLink('/app/residentes/q1')?.href, '/residents/q1');
  });

  test('chat e reserva exigem conta', () => {
    assert.deepEqual(resolveAppLink('https://agilyza.pt/app/chat/room1_uid2'), {
      href: '/conversations/room1_uid2',
      requiresAuth: true,
    });
    assert.deepEqual(resolveAppLink('https://agilyza.pt/app/reserva/room1_uid2'), {
      href: '/reservation/room1_uid2',
      requiresAuth: true,
    });
  });

  test('lista de mensagens (resumo diário por email) exige conta', () => {
    assert.deepEqual(resolveAppLink('https://agilyza.pt/app/mensagens'), {
      href: '/messages',
      requiresAuth: true,
    });
    assert.equal(resolveAppLink('https://agilyza.pt/app/mensagens/x')?.href, NOT_FOUND_HREF);
  });

  test('match: estudantes de um quarto ou os meus matches', () => {
    assert.deepEqual(resolveAppLink('/app/match/q1'), { href: '/match/q1', requiresAuth: true });
    assert.deepEqual(resolveAppLink('/app/match'), { href: '/match', requiresAuth: true });
    assert.equal(resolveAppLink('/app/match/q1/x')?.href, NOT_FOUND_HREF);
  });

  test('só o caminho (data.url das notificações)', () => {
    assert.equal(resolveAppLink('/app/chat/abc')?.href, '/conversations/abc');
    assert.equal(resolveAppLink('/app/reserva/b1?x=1')?.href, '/reservation/b1');
  });

  test('www, barra final e maiúsculas no domínio', () => {
    assert.equal(resolveAppLink('https://www.agilyza.pt/app/quarto/q1/')?.href, '/room/q1');
    assert.equal(resolveAppLink('https://AGILYZA.pt/app/quarto/q1')?.href, '/room/q1');
  });

  test('ação de email: só mode e oobCode passam para a rota', () => {
    const link = resolveAppLink(
      'https://agilyza.pt/app/auth/acao?mode=verifyEmail&oobCode=ABC-123&apiKey=k&lang=pt-PT&continueUrl=https%3A%2F%2Fx',
    );
    assert.deepEqual(link, {
      href: '/email-action?mode=verifyEmail&oobCode=ABC-123',
      requiresAuth: false,
    });
    assert.equal(
      resolveAppLink('agilyza://app/auth/acao?mode=resetPassword&oobCode=Z')?.href,
      '/email-action?mode=resetPassword&oobCode=Z',
    );
  });

  test('ação de email inválida → não encontrado', () => {
    for (const url of [
      'https://agilyza.pt/app/auth/acao?mode=verifyEmail',
      'https://agilyza.pt/app/auth/acao?mode=signIn&oobCode=x',
      'https://agilyza.pt/app/auth/outra?mode=verifyEmail&oobCode=x',
    ]) {
      assert.equal(resolveAppLink(url)?.href, NOT_FOUND_HREF, url);
    }
  });

  test('/app/... desconhecido ou com id inválido → não encontrado', () => {
    for (const url of [
      'https://agilyza.pt/app',
      'https://agilyza.pt/app/',
      'https://agilyza.pt/app/perfil',
      'https://agilyza.pt/app/quarto',
      'https://agilyza.pt/app/quarto/a/b',
      'https://agilyza.pt/app/quarto/a%2Fb',
      'https://agilyza.pt/app/chat/..',
      'agilyza://app/reserva/a.b',
    ]) {
      assert.deepEqual(resolveAppLink(url), { href: NOT_FOUND_HREF, requiresAuth: false }, url);
    }
  });

  test('links que não são /app ficam para o Router', () => {
    for (const url of [
      '',
      'agyliza://room/abc',
      'agilyza://',
      '/conversations/abc',
      '/',
      'https://agilyza.pt/',
      'https://agilyza.pt/termos',
      'https://outro.pt/app/quarto/abc',
      'https://agilyza.pt.evil.com/app/quarto/abc',
      'mailto:ola@agilyza.pt',
      'não é um url',
    ]) {
      assert.equal(resolveAppLink(url), null, url);
    }
  });
});

describe('appUrl', () => {
  test('gera o Universal Link', () => {
    assert.equal(appUrl('/quarto/abc'), 'https://agilyza.pt/app/quarto/abc');
    assert.equal(appUrl('chat/c1'), 'https://agilyza.pt/app/chat/c1');
    assert.equal(resolveAppLink(appUrl('/quarto/abc'))?.href, '/room/abc');
  });
});

describe('deepLinkStep', () => {
  const room = { href: '/room/a', requiresAuth: false };
  const chat = { href: '/conversations/a', requiresAuth: true };

  test('quartos abrem sempre, mesmo sem sessão', () => {
    assert.equal(deepLinkStep(room, false), 'open');
    assert.equal(deepLinkStep(room, true), 'open');
  });

  test('chat sem sessão pede login; com sessão abre', () => {
    assert.equal(deepLinkStep(chat, false), 'login');
    assert.equal(deepLinkStep(chat, true), 'open');
  });
});

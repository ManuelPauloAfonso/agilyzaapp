/**
 * Traduz os erros de autenticação do Firebase para pt-PT. Devolve a mensagem
 * original se o erro não for do Firebase (ex.: erros já traduzidos do
 * GoogleSignin).
 */
import { t } from '@/i18n';

export function authErrorMessage(error: unknown): string {
  const e = error as { code?: string; message?: string };
  const code = e?.code ?? '';

  if (!code) {
    return e?.message || t('Ocorreu um erro. Tente novamente');
  }

  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return t('Email ou palavra-passe incorretos');
    case 'auth/email-already-in-use':
      return t('Este email já se encontra registado');
    case 'auth/weak-password':
      return t('A palavra-passe é demasiado fraca. Use pelo menos 6 caracteres');
    case 'auth/invalid-email':
      return t('Introduza um email válido');
    case 'auth/too-many-requests':
      return t('Demasiadas tentativas. Tente novamente mais tarde');
    case 'auth/user-disabled':
      return t('Esta conta foi desativada');
    case 'auth/network-request-failed':
      return t('Sem ligação à internet. Verifique a sua ligação e tente de novo');
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return t('Início de sessão com Google cancelado');
    case 'auth/account-exists-with-different-credential':
      return t('Já existe uma conta com este email. Entre com outro método');
    case 'auth/operation-not-allowed':
      return t('Este método de início de sessão não está disponível');
    case 'ERR_REQUEST_UNKNOWN':
    case 'ERR_REQUEST_FAILED':
    case 'ERR_REQUEST_NOT_HANDLED':
      return t(
        'Não foi possível entrar com a Apple. Confirme que tem sessão iniciada no iCloud, nas Definições do iPhone',
      );
    default:
      // O código ajuda a identificar o problema a partir de uma captura de ecrã.
      return t('Ocorreu um erro. Tente novamente ({{code}})', { code });
  }
}

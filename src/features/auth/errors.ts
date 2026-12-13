/**
 * Traduz os erros de autenticação do Firebase para pt-PT. Devolve a mensagem
 * original se o erro não for do Firebase (ex.: erros já traduzidos do
 * GoogleSignin).
 */
export function authErrorMessage(error: unknown): string {
  const e = error as { code?: string; message?: string };
  const code = e?.code ?? '';

  if (!code) {
    return e?.message || 'Ocorreu um erro. Tente novamente';
  }

  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Email ou palavra-passe incorretos';
    case 'auth/email-already-in-use':
      return 'Este email já se encontra registado';
    case 'auth/weak-password':
      return 'A palavra-passe é demasiado fraca. Use pelo menos 6 caracteres';
    case 'auth/invalid-email':
      return 'Introduza um email válido';
    case 'auth/too-many-requests':
      return 'Demasiadas tentativas. Tente novamente mais tarde';
    case 'auth/user-disabled':
      return 'Esta conta foi desativada';
    case 'auth/network-request-failed':
      return 'Sem ligação à internet. Verifique a sua ligação e tente de novo';
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return 'Início de sessão com Google cancelado';
    case 'auth/account-exists-with-different-credential':
      return 'Já existe uma conta com este email. Entre com outro método';
    case 'auth/operation-not-allowed':
      return 'Este método de início de sessão não está disponível';
    case 'ERR_REQUEST_UNKNOWN':
    case 'ERR_REQUEST_FAILED':
    case 'ERR_REQUEST_NOT_HANDLED':
      return 'Não foi possível entrar com a Apple. Confirme que tem sessão iniciada no iCloud, nas Definições do iPhone';
    default:
      // O código ajuda a identificar o problema a partir de uma captura de ecrã.
      return `Ocorreu um erro. Tente novamente (${code})`;
  }
}

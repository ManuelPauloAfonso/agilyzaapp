/**
 * Caminhos no Firebase Storage (iguais aos de `storage.rules`). Sem
 * dependências de React Native para os testes (`storage-paths.test.ts`).
 */
export const storagePaths = {
  /** Foto de um quarto: versão grande (detalhe) e miniatura (cartões). */
  roomPhoto: (ownerId: string, fileId: string) => ({
    full: `rooms/${ownerId}/${fileId}-full.jpg`,
    thumb: `rooms/${ownerId}/${fileId}-thumb.jpg`,
  }),
  /** Foto de perfil (quadrada). */
  avatar: (uid: string, fileId: string) => `avatars/${uid}/${fileId}.jpg`,
};

/**
 * Caminho no Storage a partir de um URL de download do Firebase
 * (`…/o/rooms%2Fuid%2Fx-full.jpg?alt=media&token=…`). `null` se não for do Storage.
 */
export function storagePathFromUrl(url: string): string | null {
  try {
    const { hostname, pathname } = new URL(url);
    if (hostname !== 'firebasestorage.googleapis.com') return null;
    const match = pathname.match(/\/o\/(.+)$/);
    return match ? decodeURIComponent(match[1]) : null;
  } catch {
    return null;
  }
}

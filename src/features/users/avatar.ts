import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

const AVATAR_SIZE = 512;
const AVATAR_QUALITY = 0.85;

/** Reduz a foto para 512×512 px e guarda em JPEG (para enviar como avatar). */
export async function compressAvatar(uri: string): Promise<string> {
  const context = ImageManipulator.manipulate(uri);
  context.resize({ width: AVATAR_SIZE, height: AVATAR_SIZE });
  const image = await context.renderAsync();
  const result = await image.saveAsync({ compress: AVATAR_QUALITY, format: SaveFormat.JPEG });
  return result.uri;
}

/** Iniciais a mostrar quando não há foto (máx. 2 letras, em maiúsculas). */
export function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const first = parts[0]?.charAt(0) ?? '';
  const second = parts[1]?.charAt(0) ?? '';
  return `${first}${second}`.toUpperCase() || '?';
}

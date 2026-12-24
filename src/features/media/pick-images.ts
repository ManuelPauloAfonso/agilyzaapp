import * as ImagePicker from 'expo-image-picker';
import { CameraOff, ImageOff } from 'lucide-react-native';
import { dialog } from '@/components/dialog';
import { t } from '@/i18n';

export type PhotoSource = 'camera' | 'library';

/**
 * Tira uma foto (câmara do iPhone) ou escolhe da galeria. Pede a permissão
 * certa e, se for recusada, mostra `dialog.permission` (abre as Definições).
 * Devolve os URIs locais (`file://…`) ou `null` se cancelar.
 *
 * A câmara devolve sempre uma foto; a galeria até `selectionLimit`.
 */
export async function pickImages(
  source: PhotoSource,
  options: { selectionLimit?: number; square?: boolean } = {},
): Promise<string[] | null> {
  const { selectionLimit = 1, square = false } = options;

  if (source === 'camera') {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      void dialog.permission({
        icon: CameraOff,
        title: t('Sem acesso à câmara'),
        message: t('Ative o acesso à câmara para a Agyliza nas Definições e tente de novo.'),
      });
      return null;
    }
    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      allowsEditing: square,
      aspect: square ? [1, 1] : undefined,
      quality: 1,
    });
    if (result.canceled) return null;
    return result.assets.map((asset) => asset.uri);
  }

  const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!permission.granted) {
    void dialog.permission({
      icon: ImageOff,
      title: t('Sem acesso às fotos'),
      message: t('Ative o acesso às fotos para a Agyliza nas Definições e tente de novo.'),
    });
    return null;
  }
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsMultipleSelection: selectionLimit > 1,
    selectionLimit,
    orderedSelection: selectionLimit > 1,
    allowsEditing: square,
    aspect: square ? [1, 1] : undefined,
    quality: 1,
  });
  if (result.canceled) return null;
  return result.assets.slice(0, selectionLimit).map((asset) => asset.uri);
}

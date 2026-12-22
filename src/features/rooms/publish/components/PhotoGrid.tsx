import * as ImagePicker from 'expo-image-picker';
import { ImageOff, Plus, X } from 'lucide-react-native';
import { dialog } from '@/components/dialog';
import { AppImage } from '@/components/feedback/AppImage';
import { Box } from '@/components/ui/box';
import { Icon } from '@/components/ui/icon';
import { Pressable } from '@/components/ui/pressable';
import { Text } from '@/components/ui/text';
import { VStack } from '@/components/ui/vstack';
import { imageUrl } from '@/lib/cloudinary';

import type { PublishPhoto } from '../schemas';

const MAX_PHOTOS = 8;

export function PhotoGrid({
  photos,
  onChange,
}: {
  photos: PublishPhoto[];
  onChange: (photos: PublishPhoto[]) => void;
}) {
  const pickPhotos = async () => {
    const remaining = MAX_PHOTOS - photos.length;
    if (remaining <= 0) return;

    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      void dialog.permission({
        icon: ImageOff,
        title: 'Sem acesso às fotos',
        message: 'Ative o acesso às fotos para a Agyliza nas Definições e tente de novo.',
      });
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: true,
      selectionLimit: remaining,
      orderedSelection: true,
      quality: 1,
    });
    if (result.canceled) return;

    const picked = result.assets.slice(0, remaining).map(
      (asset, index): PublishPhoto => ({
        id: `${Date.now()}-${index}-${Math.random().toString(36).slice(2, 8)}`,
        uri: asset.uri,
        publicId: null,
        url: null,
        thumbUrl: null,
      }),
    );

    onChange([...photos, ...picked]);
  };

  const remove = (index: number) => {
    onChange(photos.filter((_, i) => i !== index));
  };

  const setCover = (index: number) => {
    const next = [...photos];
    const [photo] = next.splice(index, 1);
    onChange([photo, ...next]);
  };

  return (
    <VStack className="gap-3">
      <Box className="flex-row flex-wrap justify-between gap-y-4">
        {photos.map((photo, index) => (
          <VStack key={photo.id} className="w-[30%] gap-1">
            <Box className="bg-background-100 relative aspect-square overflow-hidden rounded-xl">
              <AppImage source={photo.publicId ? imageUrl(photo.publicId, 'thumb') : photo.uri} />
              <Pressable
                onPress={() => remove(index)}
                className="bg-background-0/90 absolute top-1 right-1 rounded-full p-1"
              >
                <Icon as={X} size="sm" className="text-typography-700" />
              </Pressable>
              {index === 0 ? (
                <Box className="bg-primary-500 absolute bottom-1 left-1 rounded-md px-2 py-1">
                  <Text size="2xs" bold className="text-typography-0">
                    Capa
                  </Text>
                </Box>
              ) : null}
            </Box>
            {index > 0 ? (
              <Pressable onPress={() => setCover(index)} className="items-center py-1">
                <Text size="2xs" className="text-primary-600 font-body-medium">
                  Definir como capa
                </Text>
              </Pressable>
            ) : (
              <Text size="2xs" className="text-typography-400 py-1 text-center">
                Foto de capa
              </Text>
            )}
          </VStack>
        ))}

        {photos.length < MAX_PHOTOS ? (
          <Pressable onPress={pickPhotos} className="w-[30%]">
            <Box className="border-outline-200 bg-background-50 aspect-square items-center justify-center rounded-xl border border-dashed">
              <Icon as={Plus} size="lg" className="text-primary-600" />
              <Text size="2xs" className="text-typography-500 mt-1">
                Adicionar
              </Text>
            </Box>
          </Pressable>
        ) : null}
      </Box>
    </VStack>
  );
}

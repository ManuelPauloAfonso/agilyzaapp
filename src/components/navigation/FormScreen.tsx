import { useRouter } from 'expo-router';
import { ChevronLeft } from 'lucide-react-native';
import type React from 'react';
import { KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Box } from '@/components/ui/box';
import { HStack } from '@/components/ui/hstack';
import { Icon } from '@/components/ui/icon';
import { Pressable } from '@/components/ui/pressable';
import { Text } from '@/components/ui/text';
import { VStack } from '@/components/ui/vstack';
import { t } from '@/i18n';

/**
 * Ecrã de formulário: cabeçalho com voltar, conteúdo com scroll e os botões fixos
 * em baixo. Tudo o que tenha campos vive num ecrã destes, nunca num diálogo.
 */
export function FormScreen({
  title,
  heading,
  description,
  footer,
  onBack,
  children,
}: {
  title: string;
  heading?: string;
  description?: string;
  footer?: React.ReactNode;
  onBack?: () => void;
  children?: React.ReactNode;
}) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  return (
    <Box className="bg-background-0 flex-1">
      <HStack
        className="border-outline-100 items-center gap-2 border-b px-4 py-3"
        style={{ paddingTop: insets.top + 8 }}
      >
        <Pressable
          onPress={onBack ?? (() => router.back())}
          accessibilityRole="button"
          accessibilityLabel={t('Voltar')}
          className="-ml-2 p-2"
        >
          <Icon as={ChevronLeft} size="xl" className="text-typography-700" />
        </Pressable>
        <Text className="text-typography-600 font-body-medium flex-1" numberOfLines={1}>
          {title}
        </Text>
      </HStack>
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          className="flex-1"
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingBottom: footer ? 24 : insets.bottom + 24 }}
        >
          <VStack className="gap-6 px-6 pt-6">
            {heading || description ? (
              <VStack className="gap-2">
                {heading ? (
                  <Text size="2xl" bold className="text-typography-900">
                    {heading}
                  </Text>
                ) : null}
                {description ? <Text className="text-typography-500">{description}</Text> : null}
              </VStack>
            ) : null}
            {children}
          </VStack>
        </ScrollView>
        {footer ? (
          <VStack
            className="border-outline-100 bg-background-0 gap-3 border-t px-6 pt-4"
            style={{ paddingBottom: insets.bottom + 16 }}
          >
            {footer}
          </VStack>
        ) : null}
      </KeyboardAvoidingView>
    </Box>
  );
}

import { useLocalSearchParams, useRouter } from 'expo-router';
import { Search } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { dialog } from '@/components/dialog';
import { Skeleton } from '@/components/feedback/Skeleton';
import { useFeedbackToast } from '@/components/feedback/useFeedbackToast';
import { FormScreen } from '@/components/navigation/FormScreen';
import { Button, ButtonSpinner, ButtonText } from '@/components/ui/button';
import { Input, InputField, InputIcon } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import { VStack } from '@/components/ui/vstack';
import { SectionCard } from '@/features/bookings/components/InfoCard';
import type { FoundStudent } from '@/features/roommates/api';
import { useSearchStudents } from '@/features/roommates/hooks';
import { useHouse } from '@/features/roommates/house';
import { t } from '@/i18n';
import { friendlyError } from '@/lib/errors';

const DEBOUNCE_MS = 400;

/** Senhorio: associar um estudante com conta, ou seguir para o perfil manual. */
export default function AddResidentScreen() {
  const { roomId } = useLocalSearchParams<{ roomId: string }>();
  const router = useRouter();
  const toast = useFeedbackToast();
  const [text, setText] = useState('');
  const [name, setName] = useState('');
  const house = useHouse(roomId);
  const search = useSearchStudents(house.isNew ? undefined : roomId, name);
  const [sendingId, setSendingId] = useState<string | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => setName(text.trim()), DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [text]);

  const associate = async (student: FoundStudent) => {
    setSendingId(student.id);
    try {
      await house.invite(student);
      toast.success(
        house.isNew ? t('Residente guardado') : t('Pedido enviado'),
        t('{{name}} aparece no anúncio quando confirmar.', { name: student.name }),
      );
      router.back();
    } catch (error) {
      void dialog.fromError(error, { title: t('Não foi possível adicionar') });
    } finally {
      setSendingId(null);
    }
  };

  return (
    <FormScreen
      title={t('Adicionar residente')}
      heading={t('Tem conta na Agyliza?')}
      description={t('Procure o estudante pelo nome. Ele recebe um pedido para confirmar.')}
      footer={
        <Button
          variant="outline"
          onPress={() =>
            router.replace({ pathname: '/residents/[roomId]/edit', params: { roomId } })
          }
          className="h-14 rounded-2xl"
        >
          <ButtonText>{t('Não tem conta: criar perfil')}</ButtonText>
        </Button>
      }
    >
      <Input size="md" className="bg-background-200 h-12 rounded-2xl px-4">
        <InputIcon as={Search} className="text-typography-500" />
        <InputField
          value={text}
          onChangeText={setText}
          placeholder={t('ex: João Pedro')}
          accessibilityLabel={t('Nome do estudante')}
          autoCorrect={false}
          autoCapitalize="words"
          className="placeholder:text-typography-500"
        />
      </Input>

      {search.isLoading ? <Skeleton className="h-32 w-full rounded-2xl" /> : null}
      {search.error ? (
        <Text size="sm" className="text-error-600">
          {friendlyError(search.error)}
        </Text>
      ) : null}
      {search.data?.length === 0 ? (
        <Text size="sm" className="text-typography-500 text-center">
          {t('Nenhum estudante com esse nome.')}
        </Text>
      ) : null}

      {search.data?.map((student) => {
        return (
          <SectionCard key={student.id}>
            <VStack className="gap-0.5">
              <Text bold className="text-typography-900">
                {student.name}
              </Text>
              {student.course || student.university ? (
                <Text size="sm" className="text-typography-500">
                  {[student.course, student.university].filter(Boolean).join(' · ')}
                </Text>
              ) : null}
            </VStack>
            <Button
              onPress={() => void associate(student)}
              disabled={!house.ready || sendingId !== null}
              className="h-12 rounded-2xl"
            >
              {sendingId === student.id ? <ButtonSpinner color="white" /> : null}
              <ButtonText>{t('Adicionar à casa')}</ButtonText>
            </Button>
          </SectionCard>
        );
      })}
    </FormScreen>
  );
}

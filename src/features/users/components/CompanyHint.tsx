import { useQuery } from '@tanstack/react-query';
import { CircleCheck, Info } from 'lucide-react-native';
import { HStack } from '@/components/ui/hstack';
import { Icon } from '@/components/ui/icon';
import { Pressable } from '@/components/ui/pressable';
import { Text } from '@/components/ui/text';
import { VStack } from '@/components/ui/vstack';
import { t } from '@/i18n';

import { fetchCompany } from '../api';
import { isCompanyNif } from '../nif';

/**
 * Por baixo do NIF da empresa: mostra o nome oficial (registo europeu do IVA) e
 * deixa usá-lo. Só ajuda: sem resposta não mostra nada, e nunca impede de continuar.
 */
export function CompanyHint({
  nif,
  companyName,
  onUseName,
}: {
  nif: string | undefined;
  companyName: string | undefined;
  onUseName: (name: string) => void;
}) {
  const number = nif?.trim() ?? '';
  const { data, isFetching } = useQuery({
    queryKey: ['company', number],
    queryFn: () => fetchCompany(number),
    enabled: isCompanyNif(number),
    staleTime: Infinity,
    retry: false,
    refetchInterval: false,
  });

  if (isFetching) {
    return (
      <Text size="sm" className="text-typography-500 mt-1">
        {t('A procurar a empresa…')}
      </Text>
    );
  }
  if (data?.status === 'not_found') {
    return (
      <HStack className="mt-1 items-start gap-2">
        <Icon as={Info} size="sm" className="text-typography-400 mt-0.5" />
        <Text size="sm" className="text-typography-500 flex-1">
          {t('Não encontrámos esta empresa no registo do IVA. Confirme o número; pode continuar.')}
        </Text>
      </HStack>
    );
  }
  if (data?.status !== 'found') return null;

  const { name } = data;
  const same = companyName?.trim().toLowerCase() === name.toLowerCase();
  return (
    <HStack className="mt-1 items-start gap-2">
      <Icon as={CircleCheck} size="sm" className="text-success-700 mt-0.5" />
      <VStack className="flex-1">
        <Text size="sm" className="text-typography-700 font-body-medium">
          {name}
        </Text>
        {same ? null : (
          <Pressable onPress={() => onUseName(name)} className="self-start py-1">
            <Text size="sm" className="text-primary-600 font-body-medium">
              {t('Usar este nome')}
            </Text>
          </Pressable>
        )}
      </VStack>
    </HStack>
  );
}

import { FormScreen } from '@/components/navigation/FormScreen';
import { Button, ButtonText } from '@/components/ui/button';
import { ToggleRow } from '@/components/ui/ToggleRow';
import { Text } from '@/components/ui/text';
import { analyticsAvailable, forgetDevice } from '@/features/analytics/client';
import { choiceOf, useConsentStore } from '@/features/analytics/consent';
import { SectionCard } from '@/features/bookings/components/InfoCard';
import { t } from '@/i18n';
import { openLegal } from '@/lib/legal';

/** Aceitar ou retirar o consentimento da medição, com ou sem conta. */
export default function PrivacyChoicesScreen() {
  const granted = useConsentStore(choiceOf) === true;
  const decide = useConsentStore((s) => s.decide);

  const change = (value: boolean) => {
    decide(value);
    if (!value) forgetDevice();
  };

  return (
    <FormScreen
      title={t('Privacidade e dados')}
      heading={t('O que medimos na app')}
      description={t('A escolha é sua e a app funciona da mesma forma se não aceitar.')}
    >
      {analyticsAvailable ? (
        <ToggleRow
          label={t('Ajudar a melhorar a app')}
          description={t('Estatísticas de utilização com o Google Analytics')}
          value={granted}
          onChange={change}
        />
      ) : null}
      <SectionCard>
        <Text bold className="text-typography-900">
          {t('Se aceitar, medimos')}
        </Text>
        <Text size="sm" className="text-typography-500">
          {t(
            'Os ecrãs que abre, ações como publicar um quarto ou enviar uma proposta, os erros que aparecem, o tipo de conta e dados técnicos, como o modelo do telemóvel e o país.',
          )}
        </Text>
      </SectionCard>
      <SectionCard>
        <Text bold className="text-typography-900">
          {t('Nunca medimos')}
        </Text>
        <Text size="sm" className="text-typography-500">
          {t(
            'O que escreve nas mensagens, o seu nome, email ou telefone, os seus hábitos, nem o que faz noutras aplicações. Não usamos estes dados para publicidade.',
          )}
        </Text>
      </SectionCard>
      <Button
        variant="outline"
        onPress={() => void openLegal('privacy')}
        className="h-14 rounded-2xl"
      >
        <ButtonText>{t('Política de Privacidade')}</ButtonText>
      </Button>
    </FormScreen>
  );
}

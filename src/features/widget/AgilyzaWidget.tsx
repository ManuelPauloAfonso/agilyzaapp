import { HStack, Image, Spacer, Text, VStack } from '@expo/ui/swift-ui';
import { containerBackground, font, foregroundStyle } from '@expo/ui/swift-ui/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';

import type { WidgetSummary } from './summary';

/**
 * Widget "Agilyza" do ecrã principal (pequeno e médio): pedidos e mensagens por
 * ler. Corre num runtime isolado (diretiva `'widget'`): sem hooks, sem imports
 * além do @expo/ui, e as constantes têm de estar dentro da função. Os dados
 * vêm da app (`useWidgetSync`); tocar no widget abre a app.
 */
const AgilyzaWidget = (props: WidgetSummary, environment: WidgetEnvironment) => {
  'widget';
  // Tokens do tema (primary-500, typography-900/500, background-0).
  const primary = '#E30A14';
  const ink = '#171717';
  const muted = '#737373';
  const background = '#FFFFFF';
  const medium = environment.widgetFamily === 'systemMedium';

  // O runtime do widget não tem o dicionário da app (`@/i18n`).
  const text = (pt: string, en: string) => (props.lang === 'en' ? en : pt);
  const pendingLabel =
    props.role === 'landlord'
      ? text('Propostas pendentes', 'Pending requests')
      : text('Propostas enviadas', 'Requests sent');

  const stat = (value: number, label: string, color: string) => (
    <VStack alignment="leading" spacing={0}>
      <Text
        modifiers={[font({ size: 30, weight: 'bold', design: 'rounded' }), foregroundStyle(color)]}
      >
        {String(value)}
      </Text>
      <Text modifiers={[font({ size: 12, weight: 'medium' }), foregroundStyle(muted)]}>
        {label}
      </Text>
    </VStack>
  );

  return (
    <VStack alignment="leading" spacing={6} modifiers={[containerBackground(background, 'widget')]}>
      <HStack spacing={6}>
        <Image systemName="house.fill" size={14} color={primary} />
        <Text modifiers={[font({ size: 14, weight: 'bold' }), foregroundStyle(ink)]}>Agilyza</Text>
      </HStack>
      <Spacer />
      {props.role === 'guest' ? (
        <Text modifiers={[font({ size: 13, weight: 'medium' }), foregroundStyle(muted)]}>
          {text(
            'Inicie sessão para ver as suas propostas e mensagens.',
            'Log in to see your requests and messages.',
          )}
        </Text>
      ) : medium ? (
        <HStack spacing={24}>
          {stat(props.pending, pendingLabel, primary)}
          {stat(props.unread, text('Mensagens por ler', 'Unread messages'), ink)}
          <Spacer />
        </HStack>
      ) : (
        <VStack alignment="leading" spacing={4}>
          {stat(props.pending, pendingLabel, primary)}
          <Text modifiers={[font({ size: 12, weight: 'medium' }), foregroundStyle(muted)]}>
            {`${props.unread} ${props.unread === 1 ? text('mensagem por ler', 'unread message') : text('mensagens por ler', 'unread messages')}`}
          </Text>
        </VStack>
      )}
    </VStack>
  );
};

export default createWidget('AgilyzaResumo', AgilyzaWidget, {
  role: 'guest',
  lang: 'pt',
  pending: 0,
  unread: 0,
});

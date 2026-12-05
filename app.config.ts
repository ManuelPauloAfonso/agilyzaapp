import type { ConfigContext, ExpoConfig } from 'expo/config';

/**
 * Configuração dinâmica por cima do app.json (que continua a ser a base).
 *
 * O GoogleService-Info.plist está no .gitignore, por isso não sobe para o EAS.
 * Nas builds do EAS chega pela variável de ficheiro GOOGLE_SERVICES_PLIST
 * (production e preview); localmente usa o ficheiro na raiz.
 */
export default ({ config }: ConfigContext): ExpoConfig => ({
  ...(config as ExpoConfig),
  ios: {
    ...config.ios,
    googleServicesFile: process.env.GOOGLE_SERVICES_PLIST ?? './GoogleService-Info.plist',
  },
});

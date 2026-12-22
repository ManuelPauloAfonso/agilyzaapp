import { existsSync } from 'node:fs';
import type { ConfigContext, ExpoConfig } from 'expo/config';

const LOCAL_GOOGLE_SERVICES_JSON = './google-services.json';

/** Firebase do Android (push). `undefined` enquanto o ficheiro não existir. */
const androidGoogleServicesFile =
  process.env.GOOGLE_SERVICES_JSON ??
  (existsSync(LOCAL_GOOGLE_SERVICES_JSON) ? LOCAL_GOOGLE_SERVICES_JSON : undefined);

/**
 * Configuração dinâmica por cima do app.json (que continua a ser a base).
 *
 * O GoogleService-Info.plist está no .gitignore, por isso não sobe para o EAS.
 * Nas builds do EAS chega pela variável de ficheiro GOOGLE_SERVICES_PLIST
 * (production e preview); localmente usa o ficheiro na raiz. No Android é igual,
 * com o google-services.json e a variável GOOGLE_SERVICES_JSON.
 */
export default ({ config }: ConfigContext): ExpoConfig => ({
  ...(config as ExpoConfig),
  ios: {
    ...config.ios,
    googleServicesFile: process.env.GOOGLE_SERVICES_PLIST ?? './GoogleService-Info.plist',
  },
  android: {
    ...config.android,
    ...(androidGoogleServicesFile ? { googleServicesFile: androidGoogleServicesFile } : {}),
  },
});

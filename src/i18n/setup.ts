import { getLocales } from 'expo-localization';

import { pickLanguage, setLanguage } from './index';

// Importado antes de tudo no `index.ts` da raiz: há textos em constantes de
// módulo, que só são calculados uma vez.
setLanguage(pickLanguage(getLocales()[0]?.languageCode));

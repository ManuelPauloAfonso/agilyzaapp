// Ponto de entrada da app. A língua fica definida antes de tudo; o handler das push em segundo plano tem de ficar
// registado antes de a app arrancar, por isso vem antes do expo-router.
import './src/i18n/setup';
import './src/features/notifications/background';
import 'expo-router/entry';

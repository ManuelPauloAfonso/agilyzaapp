// Ponto de entrada da app. O handler das push em segundo plano tem de ficar
// registado antes de a app arrancar, por isso vem antes do expo-router.
import './src/features/notifications/background';
import 'expo-router/entry';

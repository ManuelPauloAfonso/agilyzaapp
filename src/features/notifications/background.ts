import notifee from '@notifee/react-native';
import { getMessaging, setBackgroundMessageHandler } from '@react-native-firebase/messaging';

// Corre fora do React, no arranque (importado pelo `index.ts` da raiz).

// Com a app em segundo plano ou fechada, o sistema mostra sozinho as mensagens
// com `notification`. Não há trabalho extra; o handler tem de existir na mesma.
setBackgroundMessageHandler(getMessaging(), async () => {});

// No iOS o notifee também recebe os toques em notificações remotas. O toque é
// tratado quando a app abre (`useNotificationObserver`), por isso aqui não há
// nada a fazer; sem este handler o notifee avisa na consola.
notifee.onBackgroundEvent(async () => {});

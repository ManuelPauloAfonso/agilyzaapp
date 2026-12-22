// Ícone e cor das notificações no Android (antes vinham do plugin do
// expo-notifications). O plugin do @react-native-firebase/messaging aponta para
// `@drawable/notification_icon` e `@color/notification_icon_color`, mas não os
// cria: este plugin cria os dois recursos.
const fs = require('node:fs');
const path = require('node:path');
const { AndroidConfig, withAndroidColors, withDangerousMod } = require('expo/config-plugins');

/** @type {import('expo/config-plugins').ConfigPlugin<{ icon: string; color: string }>} */
module.exports = function withAndroidNotificationIcon(config, { icon, color }) {
  config = withAndroidColors(config, (cfg) => {
    cfg.modResults = AndroidConfig.Colors.assignColorValue(cfg.modResults, {
      name: 'notification_icon_color',
      value: color,
    });
    return cfg;
  });

  return withDangerousMod(config, [
    'android',
    async (cfg) => {
      const drawableDir = path.join(
        cfg.modRequest.platformProjectRoot,
        'app/src/main/res/drawable',
      );
      fs.mkdirSync(drawableDir, { recursive: true });
      fs.copyFileSync(
        path.join(cfg.modRequest.projectRoot, icon),
        path.join(drawableDir, 'notification_icon.png'),
      );
      return cfg;
    },
  ]);
};

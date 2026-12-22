import { useEffect, useRef } from 'react';
import { Platform } from 'react-native';

import { sameSummary, type WidgetSummary, widgetSummary } from './summary';

/**
 * Mantém o widget "Agilyza" com os números da app (os mesmos dos badges da
 * TabBar). Só escreve quando mudam. O widget só atualiza com a app aberta ou
 * em segundo plano recente; não lê o Firestore sozinho.
 */
export function useWidgetSync(input: Parameters<typeof widgetSummary>[0], ready: boolean) {
  const last = useRef<WidgetSummary | null>(null);
  const summary = widgetSummary(input);

  useEffect(() => {
    if (Platform.OS !== 'ios' || !ready) return;
    if (last.current && sameSummary(last.current, summary)) return;
    last.current = summary;
    // Import tardio: o módulo nativo só existe nos builds com o widget.
    import('./AgilyzaWidget')
      .then(({ default: widget }) => widget.updateSnapshot(summary))
      .catch(() => {
        // Build sem o módulo (ex.: Expo Go): ignora.
      });
  }, [ready, summary]);
}

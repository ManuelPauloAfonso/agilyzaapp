import { Spinner } from '@/components/ui/spinner';

/**
 * Indicador pequeno de "a atualizar" em refetch (os dados ficam visíveis).
 * Só aparece quando há dados e um pedido em curso.
 */
export function RefetchIndicator({ visible }: { visible: boolean }) {
  if (!visible) return null;
  return <Spinner size="small" color="#E30A14" />;
}

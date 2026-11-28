import { memo } from 'react';
import { Badge } from '../ui/Badge/Badge';
import { formatCost } from '@/utils/format';

/** Coût d'un appel ; « estimé » quand le back l'a calculé lui-même (prix OpenRouter), jamais présenté comme la facture du fournisseur. */
export const CostCell = memo(function CostCell({ cout, estime }: { cout: number; estime: boolean }) {
  return <>{formatCost(cout)} {estime && <Badge tone="mute">estimé</Badge>}</>;
});

import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Badge } from '@/components/ui/Badge/Badge';
import { Button } from '@/components/ui/Button/Button';
import { Card } from '@/components/ui/Card/Card';
import { DataTable, type Column } from '@/components/ui/DataTable/DataTable';
import { ErrorNotice, PageLoader } from '@/components/ui/Feedback/Feedback';
import { ListRow } from '@/components/ui/ListRow/ListRow';
import { ProgressBar } from '@/components/ui/ProgressBar/ProgressBar';
import { StatCard } from '@/components/ui/StatCard/StatCard';
import { PageHeader } from '@/components/layout/PageHeader';
import { useAsync } from '@/hooks/useAsync';
import { api } from '@/api';
import { formatDelta, formatEur, formatSeconds, formatTokens } from '@/utils/format';
import type { ModelPrice } from '@/types/models';
import s from './ApiPage.module.css';

// Defined once at module level: stable reference keeps the memoized table from re-rendering.
const COLUMNS: readonly Column<ModelPrice>[] = [
  { key: 'model', header: 'Modèle', render: (m) => <div className={s.model}><strong>{m.name}</strong><span>{m.provider}</span></div> },
  { key: 'in', header: 'Entrée (direct)', align: 'right', render: (m) => formatEur(m.inputEur) },
  { key: 'out', header: 'Sortie (direct)', align: 'right', render: (m) => formatEur(m.outputEur) },
  { key: 'or', header: 'Via OpenRouter', align: 'right', render: (m) => <Badge tone={m.openRouterDeltaPct < 0 ? 'info' : 'neutral'}>{formatDelta(m.openRouterDeltaPct)}</Badge> },
  { key: 'bench', header: 'Benchmark', width: 200, render: (m) => (
    <div className={s.bench}><div className={s.benchBar}><ProgressBar value={m.benchmark} label={`Benchmark ${m.name}`} /></div><strong>{m.benchmark}</strong></div>
  ) },
  { key: 'lat', header: 'Latence', align: 'right', render: (m) => <span className={s.muted}>{formatSeconds(m.latencyS)}</span> },
];
const rowKey = (m: ModelPrice) => m.id;

export default function ApiPage() {
  const { data, error, loading } = useAsync((signal) => api.getPrices(signal));
  const [onlyUsed, setOnlyUsed] = useState(false);
  const rows: ModelPrice[] = useMemo(() => (data ? (onlyUsed ? data.models.filter((m) => m.usedByUs) : data.models) : []), [data, onlyUsed]);

  if (error) return <ErrorNotice message="Impossible de charger les prix." />;
  if (loading || !data) return <PageLoader />;
  const { summary, transactions } = data;

  return (
    <>
      <PageHeader
        title="API & prix"
        subtitle="Tarifs fournisseurs, prix OpenRouter et benchmarks · données d'exemple"
        actions={<>
          <Button variant={onlyUsed ? 'outline' : 'dark'} aria-pressed={!onlyUsed} onClick={() => setOnlyUsed(false)}>Tous les modèles</Button>
          <Button variant={onlyUsed ? 'dark' : 'outline'} aria-pressed={onlyUsed} onClick={() => setOnlyUsed(true)}>Utilisés par nous</Button>
        </>}
      />
      <div className={s.stats}>
        <StatCard label="Coût moyen / requête" value={formatEur(summary.avgCostPerRequest, 4)} note={`${formatTokens(summary.requests)} requêtes ce mois`} />
        <StatCard label="Économie possible" value={`−${formatEur(summary.savingEur, 0)} / mois`} accent note="en basculant 2 usages via OpenRouter" />
        <StatCard label="Modèle le plus utilisé" value={summary.topModel} note={`${summary.topModelPct} % des tokens`} />
      </div>
      <Card flush>
        <div className={s.tableHead}><h2>Comparatif des modèles</h2><span className={s.muted}>Prix pour 1 M de tokens</span></div>
        <DataTable columns={COLUMNS} rows={rows} rowKey={rowKey} />
      </Card>
      <Card>
        <div className={s.tableHead}><h2>Microtransactions</h2><Link to="/suivi" className={s.more}>Tout voir</Link></div>
        <ul className={s.list}>
          {transactions.map((t) => <ListRow key={t.id} initial={t.initial} title={t.label} meta={t.meta} trailing={<span className={s.eur}>{formatEur(t.eur, 4)}</span>} />)}
        </ul>
      </Card>
    </>
  );
}

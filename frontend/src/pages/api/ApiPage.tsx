import { useDeferredValue, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/Button/Button';
import { Card } from '@/components/ui/Card/Card';
import { DataTable, type Column } from '@/components/ui/DataTable/DataTable';
import { ErrorNotice, PageLoader } from '@/components/ui/Feedback/Feedback';
import { Input, Select } from '@/components/ui/Field/Field';
import { ListRow } from '@/components/ui/ListRow/ListRow';
import { StatCard } from '@/components/ui/StatCard/StatCard';
import { PageHeader } from '@/components/layout/PageHeader';
import { TxLink } from '@/components/kaspa/TxLink';
import { useAsync } from '@/hooks/useAsync';
import { api } from '@/api';
import { formatCost, formatDate, formatEur, formatInt, formatKas } from '@/utils/format';
import type { ModelPrice } from '@/types/models';
import s from './ApiPage.module.css';

const ALL = 'Tous';
const columns = (onUse: (id: string) => void): readonly Column<ModelPrice>[] => [
  { key: 'model', header: 'Modèle', render: (m) => <div className={s.model}><strong>{m.name}</strong><span>{m.id}</span></div> },
  { key: 'ctx', header: 'Contexte', align: 'right', render: (m) => `${formatInt(Math.round(m.contextLength / 1000))} k` },
  { key: 'in', header: 'Entrée / M tokens', align: 'right', render: (m) => formatEur(m.inputPerMTok) },
  { key: 'out', header: 'Sortie / M tokens', align: 'right', render: (m) => formatEur(m.outputPerMTok) },
  { key: 'call', header: 'Appel type', align: 'right', render: (m) => <strong>{formatEur(m.coutAppelType, 4)}</strong> },
  { key: 'use', header: 'Action', render: (m) => <Button variant="soft" onClick={() => onUse(m.id)} aria-label={`Utiliser ${m.name} dans le formulaire`}>Utiliser</Button> },
];
const rowKey = (m: ModelPrice) => m.id;

export default function ApiPage() {
  const navigate = useNavigate();
  const cols = useMemo(() => columns((id) => navigate('/', { state: { modele: id } })), [navigate]);
  const models = useAsync((signal) => api.getModels(signal));
  const traces = useAsync((signal) => api.getTraces(signal));
  const [provider, setProvider] = useState(ALL);
  const [query, setQuery] = useState('');
  const q = useDeferredValue(query).trim().toLowerCase();

  const providers = useMemo(() => [ALL, ...new Set((models.data ?? []).map((m) => m.provider))], [models.data]);
  const rows = useMemo(
    () => (models.data ?? []).filter((m) => (provider === ALL || m.provider === provider) && (!q || `${m.id} ${m.name}`.toLowerCase().includes(q))),
    [models.data, provider, q],
  );

  if (models.error) return <ErrorNotice message="Impossible de charger les prix." />;
  if (!models.data) return <PageLoader />;
  const cheapest = models.data[0];
  const recent = (traces.data ?? []).slice(0, 5);
  const fees = recent.reduce((sum, t) => sum + t.feesKas, 0);

  return (
    <>
      <PageHeader title="Modèles & prix" subtitle="Prix en direct depuis OpenRouter, convertis en euros" />
      <div className={s.stats}>
        <StatCard label="Modèles comparés" value={formatInt(models.data.length)} note={`${providers.length - 1} fournisseurs`} />
        {cheapest && <StatCard label="Appel type le moins cher" value={formatEur(cheapest.coutAppelType, 4)} note={cheapest.name} accent />}
        <StatCard label="Frais Kaspa des 5 derniers appels" value={formatKas(fees)} note="coût de la preuve on-chain" />
      </div>
      <Card flush>
        <div className={s.tableHead}>
          <h2>Comparatif des modèles</h2>
          <div className={s.filters}>
            <Select label="Fournisseur" hideLabel options={providers} value={provider} onChange={(e) => setProvider(e.target.value)} />
            <Input label="Rechercher" hideLabel pill placeholder="claude, gpt, mistral…" value={query} onChange={(e) => setQuery(e.target.value)} />
          </div>
        </div>
        {rows.length ? <DataTable columns={cols} rows={rows} rowKey={rowKey} /> : <p className={s.empty}>{models.data.length ? 'Aucun modèle ne correspond.' : 'Prix indisponibles (OpenRouter injoignable).'}</p>}
        <p className={s.note}>Appel type = 1 000 tokens en entrée + 500 en sortie.</p>
      </Card>
      <Card>
        <div className={s.tableHead}><h2>Microtransactions</h2><span className={s.muted}>chaque appel = une transaction Kaspa</span></div>
        {recent.length
          ? <ul className={s.list}>{recent.map((t) => (
              <ListRow key={t.txHash + t.timestamp} initial={t.equipe[0]?.toUpperCase() ?? '?'} title={`${t.client} · ${t.modele}`}
                meta={`${t.collaborateur} · ${t.equipe} · ${formatDate(t.timestamp)}`}
                trailing={<span className={s.trail}><span className={s.eur}>{formatCost(t.cout)}</span><TxLink txHash={t.txHash} explorerUrl={t.explorerUrl} statut={t.statut} /></span>} />
            ))}</ul>
          : <p className={s.muted}>Aucun appel tracé pour l'instant.</p>}
      </Card>
    </>
  );
}

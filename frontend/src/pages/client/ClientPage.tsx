import { useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Card } from '@/components/ui/Card/Card';
import { DataTable, type Column } from '@/components/ui/DataTable/DataTable';
import { ErrorNotice, PageLoader } from '@/components/ui/Feedback/Feedback';
import { StatCard } from '@/components/ui/StatCard/StatCard';
import { PageHeader } from '@/components/layout/PageHeader';
import { TxLink } from '@/components/kaspa/TxLink';
import { CostCell } from '@/components/kaspa/CostCell';
import { TraceActions } from '@/components/kaspa/TraceActions';
import { InvoiceCheck } from '@/components/kaspa/InvoiceCheck';
import { DocumentCheck } from '@/components/kaspa/DocumentCheck';
import { useAsync } from '@/hooks/useAsync';
import { useTick } from '@/hooks/useTick';
import { api } from '@/api';
import { formatCost, formatDate, formatKas } from '@/utils/format';
import type { Trace } from '@/types/models';
import s from './ClientPage.module.css';

const COLUMNS: readonly Column<Trace>[] = [
  { key: 'date', header: 'Date', nowrap: true, render: (t) => <span className={s.muted}>{formatDate(t.timestamp)}</span> },
  { key: 'dossier', header: 'Projet / dossier', render: (t) => t.dossier },
  { key: 'user', header: 'Agent / collaborateur', render: (t) => t.collaborateur },
  { key: 'model', header: 'Modèle', render: (t) => t.modele },
  { key: 'eur', header: 'Coût', align: 'right', render: (t) => <strong><CostCell cout={t.cout} estime={t.coutEstimeAuto} /></strong> },
  { key: 'tx', header: 'Reçu Kaspa', render: (t) => <TxLink txHash={t.txHash} explorerUrl={t.explorerUrl} statut={t.statut} /> },
  { key: 'check', header: 'Vérifier', render: (t) => <TraceActions txHash={t.txHash} /> },
];
const rowKey = (t: Trace) => t.txHash + t.timestamp;

/** Écran client : uniquement les reçus et la facture d'un client, vérifiables sans faire confiance à l'entreprise. */
export default function ClientPage() {
  const nom = decodeURIComponent(useParams().nom ?? '');
  const [tick] = useTick();
  const traces = useAsync((signal) => api.getTraces(signal), [tick]);
  const invoice = useAsync((signal) => api.getInvoice(nom, signal), [nom, tick]);
  const mine = useMemo(() => (traces.data ?? []).filter((t) => t.client === nom), [traces.data, nom]);

  if (traces.error) return <ErrorNotice message={`Impossible de charger l'écran client : ${traces.error.message}`} />;
  if (!traces.data) return <PageLoader />;
  const total = mine.reduce((n, t) => n + t.cout, 0);

  return (
    <>
      <PageHeader title={`Vue client de démonstration · ${nom}`} subtitle="Reçus filtrés par client. Cette vue de démonstration utilise la session locale et ne fournit pas de contrôle d’accès." actions={<Link to="/suivi" className={s.back}>Écran entreprise</Link>} />
      <div className={s.stats}>
        <StatCard label="Coût IA de vos projets" value={formatCost(total)} note={`${mine.length} reçu(s)`} accent />
        {invoice.data && <StatCard label="Frais réseau Kaspa" value={formatKas(invoice.data.fraisReseauKas)} note="payés par le prestataire" />}
      </div>
      <Card flush>
        <div className={s.head}><h2>Vos reçus</h2></div>
        {mine.length ? <DataTable columns={COLUMNS} rows={mine} rowKey={rowKey} minWidth={1000} /> : <p className={s.empty}>Aucun appel IA tracé pour ce client.</p>}
        <div className={s.foot}><InvoiceCheck client={nom} /></div>
      </Card>
      <DocumentCheck client={nom} />
    </>
  );
}

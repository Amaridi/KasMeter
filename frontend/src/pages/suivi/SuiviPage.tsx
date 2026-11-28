import { useDeferredValue, useMemo, useState } from 'react';
import { Badge, type BadgeTone } from '@/components/ui/Badge/Badge';
import { Button } from '@/components/ui/Button/Button';
import { Card } from '@/components/ui/Card/Card';
import { DataTable, type Column } from '@/components/ui/DataTable/DataTable';
import { ErrorNotice, PageLoader } from '@/components/ui/Feedback/Feedback';
import { Input } from '@/components/ui/Field/Field';
import { SegmentedControl } from '@/components/ui/SegmentedControl/SegmentedControl';
import { PageHeader } from '@/components/layout/PageHeader';
import { useAsync, type AsyncState } from '@/hooks/useAsync';
import { api } from '@/api';
import { formatEur, formatInt } from '@/utils/format';
import type { CallLog, Invoice, InvoiceStatus } from '@/types/models';
import s from './SuiviPage.module.css';

type View = 'team' | 'client';
const TABS = [{ id: 'team', label: 'Équipes' }, { id: 'client', label: 'Clients' }] as const;
const INVOICE_TONE: Record<InvoiceStatus, BadgeTone> = { open: 'neutral', due: 'warn', paid: 'info' };
const INVOICE_LABEL: Record<InvoiceStatus, string> = { open: 'En cours', due: 'À payer', paid: 'Payée' };

const COLUMNS: readonly Column<CallLog>[] = [
  { key: 'date', header: 'Date', nowrap: true, render: (l) => <span className={s.muted}>{l.date}</span> },
  { key: 'who', header: 'Équipe / client', render: (l) => <strong>{l.who}</strong> },
  { key: 'user', header: 'Utilisateur', render: (l) => l.user },
  { key: 'key', header: 'Clé', render: (l) => <Badge tone="mute">{l.key}</Badge> },
  { key: 'model', header: 'Modèle', render: (l) => l.model },
  { key: 'tok', header: 'Tokens', align: 'right', render: (l) => formatInt(l.tokens) },
  { key: 'eur', header: 'Coût', align: 'right', render: (l) => <strong>{formatEur(l.eur, 4)}</strong> },
];
const logKey = (l: CallLog) => l.id;

function InvoiceRow({ f }: { f: Invoice }) {
  return (
    <li className={s.invoice}>
      <div className={s.invText}><strong>{f.month}</strong><span className={s.muted}>{f.detail}</span></div>
      <Badge tone={INVOICE_TONE[f.status]}>{INVOICE_LABEL[f.status]}</Badge>
      <strong className={s.invEur}>{formatEur(f.eur)}</strong>
      <a href="#pdf" className={s.pdf} aria-label={`Télécharger la facture ${f.month} en PDF`}>PDF</a>
    </li>
  );
}

export default function SuiviPage() {
  const logs: AsyncState<CallLog[]> = useAsync((signal) => api.getCallLogs(signal));
  const invoices: AsyncState<Invoice[]> = useAsync((signal) => api.getInvoices(signal));
  const [view, setView] = useState<View>('team');
  const [query, setQuery] = useState('');
  const deferred: string = useDeferredValue(query);

  const rows: CallLog[] = useMemo(() => {
    const q = deferred.trim().toLowerCase();
    return (logs.data ?? []).filter((l) => l.kind === view && (!q || `${l.who} ${l.user} ${l.key} ${l.model}`.toLowerCase().includes(q)));
  }, [logs.data, view, deferred]);

  if (logs.error || invoices.error) return <ErrorNotice message="Impossible de charger le suivi." />;

  return (
    <>
      <PageHeader title="Suivi & factures" subtitle="Chaque appel tracé, par équipe et par client · données d'exemple" actions={<Button>Exporter CSV</Button>} />
      <div className={s.filters}>
        <SegmentedControl label="Vue" tabs={TABS} value={view} onChange={setView} />
        <div className={s.search}><Input label="Rechercher" hideLabel pill placeholder="Clé, utilisateur, modèle…" value={query} onChange={(e) => setQuery(e.target.value)} /></div>
        <Button variant="outline">Toutes les équipes</Button>
        <Button variant="outline">7 derniers jours</Button>
      </div>
      <Card flush>
        <div className={s.head}><h2>Traçabilité des appels</h2></div>
        {logs.loading ? <PageLoader /> : <DataTable columns={COLUMNS} rows={rows} rowKey={logKey} />}
      </Card>
      <Card>
        <h2 className={s.h2}>Factures</h2>
        {invoices.loading ? <PageLoader /> : <ul className={s.invoices}>{(invoices.data ?? []).map((f) => <InvoiceRow key={f.id} f={f} />)}</ul>}
      </Card>
    </>
  );
}

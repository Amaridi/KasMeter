import { useCallback, useDeferredValue, useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/Button/Button';
import { Card } from '@/components/ui/Card/Card';
import { DataTable, type Column } from '@/components/ui/DataTable/DataTable';
import { ErrorNotice, PageLoader } from '@/components/ui/Feedback/Feedback';
import { Input, Select, Textarea } from '@/components/ui/Field/Field';
import { SegmentedControl } from '@/components/ui/SegmentedControl/SegmentedControl';
import { PageHeader } from '@/components/layout/PageHeader';
import { TxLink } from '@/components/kaspa/TxLink';
import { CostCell } from '@/components/kaspa/CostCell';
import { ProofScope } from '@/components/kaspa/ProofScope';
import { TraceActions } from '@/components/kaspa/TraceActions';
import { InvoiceCheck } from '@/components/kaspa/InvoiceCheck';
import { DocumentCheck } from '@/components/kaspa/DocumentCheck';
import { useAsync } from '@/hooks/useAsync';
import { useTick } from '@/hooks/useTick';
import { api } from '@/api';
import { formatCost, formatDate, formatInt, formatKas } from '@/utils/format';
import { readLastTrace } from '@/utils/lastTrace';
import type { GroupStats, InvoiceIntegrity, InvoiceLine, Stats, Trace, VerifyResult } from '@/types/models';
import s from './SuiviPage.module.css';

type View = 'equipe' | 'client' | 'collaborateur' | 'modele';
const TABS = [
  { id: 'equipe', label: 'Équipes' }, { id: 'client', label: 'Clients' },
  { id: 'collaborateur', label: 'Agents / collaborateurs' }, { id: 'modele', label: 'Modèles' },
] as const;

function groups(d: Stats, v: View): GroupStats[] {
  if (v === 'equipe') return d.equipes.map((t) => ({ nom: t.equipe, appels: t.appels, cout: t.consomme }));
  return v === 'client' ? d.parClient : v === 'collaborateur' ? d.parCollaborateur : d.parModele;
}
const GROUP_COLUMNS: readonly Column<GroupStats>[] = [
  { key: 'nom', header: 'Nom', render: (g) => <strong>{g.nom}</strong> },
  { key: 'appels', header: 'Appels', align: 'right', render: (g) => formatInt(g.appels) },
  { key: 'cout', header: 'Coût', align: 'right', render: (g) => formatCost(g.cout) },
];

const traceColumns = (onTampered: () => void): readonly Column<Trace>[] => [
  { key: 'date', header: 'Date', nowrap: true, render: (t) => <span className={s.muted}>{formatDate(t.timestamp)}</span> },
  { key: 'who', header: 'Équipe / client', render: (t) => <div className={s.stack}><strong>{t.equipe}</strong><span className={s.muted}>{t.client}</span></div> },
  { key: 'user', header: 'Agent / collaborateur', render: (t) => t.collaborateur },
  { key: 'dossier', header: 'Projet / dossier', render: (t) => t.dossier },
  { key: 'model', header: 'Modèle', render: (t) => t.modele },
  { key: 'eur', header: 'Coût', align: 'right', render: (t) => <strong><CostCell cout={t.cout} estime={t.coutEstimeAuto} /></strong> },
  { key: 'tx', header: 'Reçu Kaspa', render: (t) => <TxLink txHash={t.txHash} explorerUrl={t.explorerUrl} statut={t.statut} /> },
  { key: 'integrity', header: 'Intégrité', render: (t) => <TraceActions txHash={t.txHash} onTampered={onTampered} /> },
];
const INVOICE_COLUMNS: readonly Column<InvoiceLine>[] = [
  { key: 'date', header: 'Date', nowrap: true, render: (l) => formatDate(l.timestamp) },
  { key: 'dossier', header: 'Projet / dossier', render: (l) => l.dossier },
  { key: 'user', header: 'Agent / collaborateur', render: (l) => l.collaborateur },
  { key: 'model', header: 'Modèle', render: (l) => l.modele },
  { key: 'eur', header: 'Montant', align: 'right', render: (l) => formatCost(l.cout) },
  { key: 'tx', header: 'Reçu', render: (l) => <TxLink txHash={l.txHash} explorerUrl={l.explorerUrl} statut={l.statut} /> },
];
const traceKey = (t: { txHash: string; timestamp: string }) => t.txHash + t.timestamp;
const groupKey = (g: GroupStats) => g.nom;

function InvoiceCard({ clients, tick, tampers }: { clients: string[]; tick: number; tampers: number }) {
  const [client, setClient] = useState('');
  const [check, setCheck] = useState<InvoiceIntegrity | null>(null);
  const current = client || clients[0] || '';
  const inv = useAsync((signal) => (current ? api.getInvoice(current, signal) : Promise.resolve(null)), [current, tick]);
  return (
    <Card flush className="print-area">
      <div className={s.head}>
        <h2>Facture client{inv.data && <span className="print-only"> · {inv.data.client}</span>}</h2>
        {clients.length > 0 && (
          <div className={`${s.invoiceTools} no-print`}>
            <div className={s.pick}><Select label="Client" hideLabel options={clients} value={current} onChange={(e) => setClient(e.target.value)} /></div>
            <Button variant="outline" disabled={!inv.data} onClick={() => window.print()}>Imprimer la facture</Button>
            {current && <Link to={`/client/${encodeURIComponent(current)}`} className={s.linkBtn}>Écran client</Link>}
          </div>
        )}
      </div>
      {!current ? <p className={s.empty}>Aucun appel tracé pour l'instant.</p>
        : !inv.data ? <PageLoader />
        : <>
            <DataTable columns={INVOICE_COLUMNS} rows={inv.data.lignes} rowKey={traceKey} minWidth={720} />
            <div className={s.invoiceCheck}><InvoiceCheck client={current} refresh={tampers} onResult={setCheck} /></div>
            <p className={s.total}><strong>Total : {formatCost(inv.data.totalEur)}</strong> · {inv.data.nbAppels} appel(s) · émise le {formatDate(inv.data.emiseLe)} · frais réseau Kaspa {formatKas(inv.data.fraisReseauKas)} · {check?.integre === false ? 'attention : la vérification a détecté des lignes altérées, ce total ne correspond plus aux reçus.' : 'chaque ligne est prouvée par une transaction Kaspa.'}</p>
          </>}
    </Card>
  );
}

function AuditCard({ dossiers, tick, onTampered }: { dossiers: string[]; tick: number; onTampered: () => void }) {
  const columns = useMemo(() => traceColumns(onTampered), [onTampered]);
  const [dossier, setDossier] = useState('');
  const current = dossier || dossiers[0] || '';
  const audit = useAsync((signal) => (current ? api.getAudit(current, signal) : Promise.resolve(null)), [current, tick]);
  const total = audit.data?.reduce((sum, t) => sum + t.cout, 0) ?? 0;
  return (
    <Card flush>
      <div className={s.head}>
        <h2>Audit d'un projet / dossier</h2>
        {dossiers.length > 0 && <div className={s.pick}><Select label="Dossier" hideLabel options={dossiers} value={current} onChange={(e) => setDossier(e.target.value)} /></div>}
      </div>
      {!current ? <p className={s.empty}>Aucun appel tracé pour l'instant.</p>
        : audit.error ? <ErrorNotice message={audit.error.message} />
        : !audit.data ? <PageLoader />
        : <>
            <DataTable columns={columns} rows={audit.data} rowKey={traceKey} minWidth={1100} />
            <p className={s.total}><strong>{audit.data.length} appel(s) · {formatCost(total)}</strong> sur le dossier {current} : chaque ligne est un appel IA prouvé sur Kaspa.</p>
          </>}
    </Card>
  );
}

async function verifyWithRetry(txHash: string, prompt: string): Promise<VerifyResult> {
  // L'API publique Kaspa met 1 à 3 s à indexer une transaction toute neuve.
  for (let i = 0; ; i++) {
    const r = await api.verify(txHash, prompt);
    if (r.valide || !r.raison || i >= 2) return r;
    await new Promise((ok) => setTimeout(ok, 2000));
  }
}

function VerifyCard() {
  const [form, setForm] = useState(readLastTrace);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<VerifyResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true); setResult(null); setError(null);
    try { setResult(await verifyWithRetry(form.txHash.trim(), form.prompt)); }
    catch (err) { setError(err instanceof Error ? err.message : String(err)); }
    finally { setBusy(false); }
  };
  return (
    <Card as="form" className={s.verify} onSubmit={submit}>
      <h2>Vérifier un reçu</h2>
      <p className={s.muted}>Relit la transaction sur le réseau Kaspa (API publique) et compare son empreinte au prompt : aucune confiance en KasTrace n'est nécessaire.</p>
      <Input label="txHash" required className={s.mono} value={form.txHash} onChange={(e) => setForm((f) => ({ ...f, txHash: e.target.value }))} />
      <Textarea label="Prompt original (détenu par le cabinet)" required value={form.prompt} onChange={(e) => setForm((f) => ({ ...f, prompt: e.target.value }))} />
      <div><Button type="submit" disabled={busy}>{busy ? 'Lecture de la transaction…' : 'Vérifier on-chain'}</Button></div>
      {error && <ErrorNotice message={error} />}
      {result && (result.valide
        ? <p className={s.valid}>Conforme : l'empreinte du prompt correspond au payload on-chain.{result.explorerUrl && <> <a href={result.explorerUrl} target="_blank" rel="noreferrer">Voir sur l'explorateur</a></>}</p>
        : <p className={s.invalid}>{result.empreinteOnChain == null && result.raison ? `Vérification impossible : ${result.raison}.` : `Non conforme : ${result.raison ?? 'empreinte différente'}.`}</p>)}
    </Card>
  );
}

export default function SuiviPage() {
  const [tick, reload] = useTick();
  // Un log modifié invalide les vérifications d'intégrité affichées : on les efface (le tick auto, lui, ne le fait pas).
  const [tampers, setTampers] = useState(0);
  const onTampered = useCallback(() => { setTampers((n) => n + 1); reload(); }, [reload]);
  const columns = useMemo(() => traceColumns(onTampered), [onTampered]);
  const stats = useAsync((signal) => api.getStats(signal), [tick]);
  const traces = useAsync((signal) => api.getTraces(signal), [tick]);
  const [view, setView] = useState<View>('equipe');
  const [query, setQuery] = useState('');
  const q = useDeferredValue(query).trim().toLowerCase();

  const rows = useMemo(
    () => (traces.data ?? []).filter((t) => !q || `${t.equipe} ${t.client} ${t.collaborateur} ${t.dossier} ${t.modele} ${t.txHash}`.toLowerCase().includes(q)),
    [traces.data, q],
  );
  const dossiers = useMemo(() => [...new Set((traces.data ?? []).map((t) => t.dossier))], [traces.data]);
  const clients = useMemo(() => (stats.data?.parClient ?? []).map((c) => c.nom), [stats.data]);

  if (stats.error || traces.error) return <ErrorNotice message="Impossible de charger le suivi." />;
  if (!stats.data) return <PageLoader />;

  return (
    <>
      <PageHeader title="Suivi & factures" subtitle="Coût par projet, agent et modèle ; chaque ligne est un reçu vérifiable sur Kaspa" />
      <Card flush>
        <div className={s.head}><h2>Consommation</h2><SegmentedControl label="Regrouper par" tabs={TABS} value={view} onChange={setView} /></div>
        <DataTable columns={GROUP_COLUMNS} rows={groups(stats.data, view)} rowKey={groupKey} minWidth={420} />
      </Card>
      <Card flush>
        <div className={s.head}>
          <h2>Traçabilité des appels</h2>
          <div className={s.search}><Input label="Rechercher" hideLabel pill placeholder="Équipe, client, dossier, txHash…" value={query} onChange={(e) => setQuery(e.target.value)} /></div>
        </div>
        {rows.length ? <DataTable columns={columns} rows={rows} rowKey={traceKey} minWidth={1100} /> : <p className={s.empty}>Aucun appel.</p>}
      </Card>
      <InvoiceCard clients={clients} tick={tick} tampers={tampers} />
      <AuditCard dossiers={dossiers} tick={tick} onTampered={onTampered} />
      <VerifyCard />
      <DocumentCheck />
      <ProofScope />
    </>
  );
}

import { memo, useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/Button/Button';
import { Card } from '@/components/ui/Card/Card';
import { DataTable, type Column } from '@/components/ui/DataTable/DataTable';
import { ProgressBar } from '@/components/ui/ProgressBar/ProgressBar';
import { StatCard } from '@/components/ui/StatCard/StatCard';
import { ErrorNotice, PageLoader } from '@/components/ui/Feedback/Feedback';
import { Input, Select, Textarea } from '@/components/ui/Field/Field';
import { PageHeader } from '@/components/layout/PageHeader';
import { TxLink } from '@/components/kaspa/TxLink';
import { useAsync } from '@/hooks/useAsync';
import { useTick } from '@/hooks/useTick';
import { useSession } from '@/app/session';
import { api } from '@/api';
import { rememberLastTrace } from '@/utils/lastTrace';
import { formatCost, formatDate, formatEur, formatKas, shortHash } from '@/utils/format';
import type { AiCallInput, AiCallResult, TeamStats, Trace } from '@/types/models';
import s from './AccueilPage.module.css';

const HOT = 80;

const TeamCard = memo(function TeamCard({ t }: { t: TeamStats }) {
  const pct = t.budget > 0 ? (t.consomme / t.budget) * 100 : 0;
  const hot = pct >= HOT;
  return (
    <Card as="div" className={s.team}>
      <div className={s.teamName}>{t.equipe}</div>
      <span className={s.teamEur}>{formatCost(t.consomme)}</span>
      <span className={s.muted}>{t.appels} appel(s) · budget {formatEur(t.budget, 0)}</span>
      <ProgressBar value={pct} label={`Budget ${t.equipe}`} tone={hot ? 'alert' : 'blue'} height={6} />
      <span className={hot ? s.pctHot : s.pct}>{pct.toFixed(1)} % du budget · reste {formatCost(t.reste)}</span>
    </Card>
  );
});

const COLUMNS: readonly Column<Trace>[] = [
  { key: 'date', header: 'Date', nowrap: true, render: (t) => <span className={s.muted}>{formatDate(t.timestamp)}</span> },
  { key: 'collab', header: 'Collaborateur', render: (t) => <strong>{t.collaborateur}</strong> },
  { key: 'dossier', header: 'Dossier', render: (t) => t.dossier },
  { key: 'modele', header: 'Modèle', render: (t) => t.modele },
  { key: 'cout', header: 'Coût', align: 'right', render: (t) => formatCost(t.cout) },
  { key: 'tx', header: 'Preuve Kaspa', render: (t) => <TxLink txHash={t.txHash} explorerUrl={t.explorerUrl} statut={t.statut} /> },
];
const rowKey = (t: Trace) => t.txHash + t.timestamp;

const DEFAULT: AiCallInput = {
  collaborateur: 'alice', equipe: 'juridique', client: 'Boulangerie Martin', dossier: 'DOS-2026-042',
  modele: 'anthropic/claude-sonnet-5.5', prompt: 'Résume le bail commercial ci-joint et liste les clauses à risque.',
};

function TraceForm({ models, onDone }: { models: string[]; onDone: (r: AiCallResult, prompt: string) => void }) {
  const [form, setForm] = useState(DEFAULT);
  const [cout, setCout] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [last, setLast] = useState<AiCallResult | null>(null);
  const set = (k: keyof AiCallInput) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true); setError(null);
    try {
      const r = await api.traceCall({ ...form, ...(cout === '' ? {} : { coutEstime: Number(cout) }) });
      setLast(r); onDone(r, form.prompt);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally { setBusy(false); }
  };

  return (
    <Card as="form" className={s.form} onSubmit={submit}>
      <h2>Tracer un appel IA</h2>
      <div className={s.grid}>
        <Input label="Collaborateur" required value={form.collaborateur} onChange={set('collaborateur')} />
        <Input label="Équipe" required value={form.equipe} onChange={set('equipe')} />
        <Input label="Client" required value={form.client} onChange={set('client')} />
        <Input label="Dossier" required value={form.dossier} onChange={set('dossier')} />
        {models.length
          ? <Select label="Modèle" options={models} value={form.modele} onChange={set('modele')} />
          : <Input label="Modèle" required value={form.modele} onChange={set('modele')} />}
        <Input label="Coût (€)" hint="Vide = estimé via les prix du modèle" type="number" step="any" min="0" value={cout} onChange={(e) => setCout(e.target.value)} />
      </div>
      <Textarea label="Prompt" hint="Seule son empreinte SHA-256 part sur la blockchain" required value={form.prompt} onChange={set('prompt')} />
      <div className={s.formFoot}>
        <Button type="submit" disabled={busy}>{busy ? 'Envoi de la transaction…' : 'Tracer sur Kaspa'}</Button>
        {last && !error && (
          <span className={s.ok}>
            Tracé : <TxLink txHash={last.txHash} explorerUrl={last.explorerUrl} statut={last.statut} /> · empreinte <code>{shortHash(last.empreinte)}</code> · {formatCost(last.cout)}
          </span>
        )}
      </div>
      {error && <ErrorNotice message={error} />}
    </Card>
  );
}

export default function AccueilPage() {
  const { session } = useSession();
  const [tick, reload] = useTick();
  const stats = useAsync((signal) => api.getStats(signal), [tick]);
  const traces = useAsync((signal) => api.getTraces(signal), [tick]);
  const models = useAsync((signal) => api.getModels(signal));

  if (stats.error) return <ErrorNotice message={`Impossible de charger le tableau de bord : ${stats.error.message}`} />;
  if (!stats.data) return <PageLoader />;
  const d = stats.data;

  return (
    <>
      <PageHeader title={`Bonjour ${session?.email.split('@')[0] ?? ''}`} subtitle="Chaque appel IA est prouvé par une transaction Kaspa" />
      <section className={s.hero}>
        <div className={s.heroMain}>
          <span className={s.heroLabel}>Coût IA tracé</span>
          <span className={s.heroValue}>{formatCost(d.totalCout)}</span>
          <span className={s.heroLabel}>{d.totalAppels} appel(s) · {d.txOnChain} transaction(s) on-chain</span>
        </div>
        <div className={s.heroSide}>
          <div className={s.heroRow}><span className={s.heroLabel}>Frais réseau Kaspa</span><strong>{formatKas(d.fraisReseauKas)}</strong></div>
          <span className={s.heroSmall}>Le coût de la preuve est négligeable devant le coût de l'IA.</span>
        </div>
      </section>

      <section className={s.block}>
        <h2>Budgets par équipe <span className={s.muted}>· covenant simulé</span></h2>
        <div className={s.teams}>{d.equipes.map((t) => <TeamCard key={t.equipe} t={t} />)}</div>
      </section>

      <TraceForm models={(models.data ?? []).map((m) => m.id)} onDone={(r, prompt) => { reload(); rememberLastTrace(r.txHash, prompt); }} />

      <div className={s.stats}>
        {d.parCollaborateur.slice(0, 3).map((c) => <StatCard key={c.nom} label={c.nom} value={formatCost(c.cout)} note={`${c.appels} appel(s)`} />)}
      </div>

      <Card flush>
        <div className={s.tableHead}><h2>Derniers appels</h2></div>
        {traces.data?.length
          ? <DataTable columns={COLUMNS} rows={traces.data.slice(0, 10)} rowKey={rowKey} />
          : <p className={s.empty}>Aucun appel tracé. Utilisez le formulaire ci-dessus ou Swagger (/api sur le back).</p>}
      </Card>
    </>
  );
}

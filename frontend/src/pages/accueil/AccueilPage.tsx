import { memo, useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { useLocation } from 'react-router-dom';
import { Button } from '@/components/ui/Button/Button';
import { Card } from '@/components/ui/Card/Card';
import { DataTable, type Column } from '@/components/ui/DataTable/DataTable';
import { ProgressBar } from '@/components/ui/ProgressBar/ProgressBar';
import { StatCard } from '@/components/ui/StatCard/StatCard';
import { ErrorNotice, PageLoader } from '@/components/ui/Feedback/Feedback';
import { Input, Select, Textarea } from '@/components/ui/Field/Field';
import { PageHeader } from '@/components/layout/PageHeader';
import { TxLink } from '@/components/kaspa/TxLink';
import { CostCell } from '@/components/kaspa/CostCell';
import { useAsync } from '@/hooks/useAsync';
import { useTick } from '@/hooks/useTick';
import { useSession } from '@/app/session';
import { api } from '@/api';
import { rememberLastTrace } from '@/utils/lastTrace';
import { hashFile } from '@/utils/hashFile';
import { formatCost, formatDate, formatEur, formatKas, shortHash } from '@/utils/format';
import type { AiCallInput, AiCallResult, DocumentRef, TeamStats, Trace } from '@/types/models';
import s from './AccueilPage.module.css';

const HOT = 80;
const MAX_DOCS = 5;

function BudgetEditor({ t, onSaved }: { t: TeamStats; onSaved: () => void }) {
  const [open, setOpen] = useState(false);
  const [montant, setMontant] = useState(String(t.budget));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const save = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true); setError(null);
    try { await api.setBudget(t.equipe, Number(montant)); setOpen(false); onSaved(); }
    catch (err) { setError(err instanceof Error ? err.message : String(err)); }
    finally { setBusy(false); }
  };

  if (!open) return <Button variant="outline" onClick={() => { setMontant(String(t.budget)); setOpen(true); }}>Modifier le budget</Button>;
  return (
    <form className={s.budgetForm} onSubmit={save}>
      <Input label={`Budget ${t.equipe} (€)`} type="number" min="0" step="any" required value={montant} onChange={(e) => setMontant(e.target.value)} />
      <div className={s.budgetActions}>
        <Button type="submit" disabled={busy}>{busy ? 'Enregistrement…' : 'Enregistrer'}</Button>
        <Button variant="outline" onClick={() => setOpen(false)}>Annuler</Button>
      </div>
      {error && <ErrorNotice message={error} />}
    </form>
  );
}

const TeamCard = memo(function TeamCard({ t, onSaved }: { t: TeamStats; onSaved: () => void }) {
  const pct = t.budget > 0 ? (t.consomme / t.budget) * 100 : 0;
  const hot = pct >= HOT;
  return (
    <Card as="div" className={s.team}>
      <div className={s.teamName}>{t.equipe}</div>
      <span className={s.teamEur}>{formatCost(t.consomme)}</span>
      <span className={s.muted}>{t.appels} appel(s) · budget {formatEur(t.budget, 0)}</span>
      <ProgressBar value={pct} label={`Budget ${t.equipe}`} tone={hot ? 'alert' : 'blue'} height={6} />
      <span className={hot ? s.pctHot : s.pct}>{pct.toFixed(1)} % du budget · reste {formatCost(t.reste)}</span>
      <BudgetEditor t={t} onSaved={onSaved} />
    </Card>
  );
});

const COLUMNS: readonly Column<Trace>[] = [
  { key: 'date', header: 'Date', nowrap: true, render: (t) => <span className={s.muted}>{formatDate(t.timestamp)}</span> },
  { key: 'collab', header: 'Agent / collaborateur', render: (t) => <strong>{t.collaborateur}</strong> },
  { key: 'dossier', header: 'Projet / dossier', render: (t) => t.dossier },
  { key: 'modele', header: 'Modèle', render: (t) => t.modele },
  { key: 'cout', header: 'Coût', align: 'right', render: (t) => <CostCell cout={t.cout} estime={t.coutEstimeAuto} /> },
  { key: 'tx', header: 'Reçu Kaspa', render: (t) => <TxLink txHash={t.txHash} explorerUrl={t.explorerUrl} statut={t.statut} /> },
];
const rowKey = (t: Trace) => t.txHash + t.timestamp;

const DEFAULT: AiCallInput = {
  collaborateur: 'alice', equipe: 'juridique', client: 'Boulangerie Martin', dossier: 'DOS-2026-042',
  modele: 'anthropic/claude-sonnet-5.5', prompt: 'Résume le bail commercial ci-joint et liste les clauses à risque.',
};

function TraceForm({ models, initialModel, onDone }: { models: string[]; initialModel?: string; onDone: (r: AiCallResult, prompt: string) => void }) {
  const [form, setForm] = useState<AiCallInput>(() => (initialModel ? { ...DEFAULT, modele: initialModel } : DEFAULT));
  const ref = useRef<HTMLDivElement>(null);
  // Arrivée depuis « Modèles & prix » : amène le formulaire pré-rempli dans la vue.
  useEffect(() => { if (initialModel) ref.current?.scrollIntoView({ block: 'center' }); }, [initialModel]);
  const [cout, setCout] = useState('');
  const [docs, setDocs] = useState<DocumentRef[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [last, setLast] = useState<(AiCallResult & { estime: boolean }) | null>(null);
  const set = (k: keyof AiCallInput) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const addFiles = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = [...(e.target.files ?? [])];
    e.target.value = '';
    try {
      const hashed = await Promise.all(files.map(hashFile));
      setDocs((d) => [...d, ...hashed].slice(0, MAX_DOCS));
    } catch (err) { setError(err instanceof Error ? err.message : String(err)); }
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true); setError(null);
    try {
      const r = await api.traceCall({ ...form, ...(cout === '' ? {} : { coutEstime: Number(cout) }), ...(docs.length ? { documents: docs } : {}) });
      setLast({ ...r, estime: cout === '' }); onDone(r, form.prompt); setDocs([]);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally { setBusy(false); }
  };

  return (
    <div ref={ref}>
    <Card as="form" className={s.form} onSubmit={submit}>
      <div className={s.formHead}>
        <h2>Tracer un appel IA</h2>
        <p className={s.muted}>Seules des empreintes partent sur Kaspa, jamais le texte.</p>
      </div>

      <section className={s.step}>
        <span className={s.stepNum}>1</span>
        <div className={s.stepBody}>
          <h3>Le prompt</h3>
          <Textarea label="Prompt envoyé à l'IA" hideLabel required value={form.prompt} onChange={set('prompt')} />
        </div>
      </section>

      <section className={s.step}>
        <span className={s.stepNum}>2</span>
        <div className={s.stepBody}>
          <h3>Qui, et pour quel client</h3>
          <div className={s.grid2}>
            <Input label="Collaborateur" required value={form.collaborateur} onChange={set('collaborateur')} />
            <Input label="Équipe" required value={form.equipe} onChange={set('equipe')} />
            <Input label="Client" required value={form.client} onChange={set('client')} />
            <Input label="Dossier" required value={form.dossier} onChange={set('dossier')} />
          </div>
        </div>
      </section>

      <section className={s.step}>
        <span className={s.stepNum}>3</span>
        <div className={s.stepBody}>
          <h3>Modèle et documents</h3>
          {models.length
            ? <Select label="Modèle" options={models} value={form.modele} onChange={set('modele')} />
            : <Input label="Modèle" required value={form.modele} onChange={set('modele')} />}
          <label className={`${s.drop} ${docs.length >= MAX_DOCS ? s.dropOff : ''}`}>
            <input type="file" multiple className="sr-only" disabled={docs.length >= MAX_DOCS} onChange={addFiles} />
            <strong>+ Joindre un document</strong>
            <span>Le fichier reste sur votre poste : seule son empreinte est tracée.</span>
          </label>
          {docs.length > 0 && (
            <ul className={s.docList}>{docs.map((d) => (
              <li key={d.sha256}><span>{d.nom}</span>
                <button type="button" className={s.rm} onClick={() => setDocs((l) => l.filter((x) => x !== d))} aria-label={`Retirer ${d.nom}`}>Retirer</button></li>
            ))}</ul>
          )}
          <details className={s.adv}>
            <summary>Saisir le coût à la main (sinon calculé automatiquement)</summary>
            <Input label="Coût (€)" type="number" step="any" min="0" value={cout} onChange={(e) => setCout(e.target.value)} />
          </details>
        </div>
      </section>
      <div className={s.formFoot}>
        <Button type="submit" size="lg" disabled={busy}>{busy ? 'Gravure sur Kaspa…' : 'Graver le reçu sur Kaspa'}</Button>
        {last && !error && (
          <span className={s.ok}>
            Tracé : <TxLink txHash={last.txHash} explorerUrl={last.explorerUrl} statut={last.statut} /> · empreinte <code>{shortHash(last.empreinte)}</code> · <CostCell cout={last.cout} estime={last.estime} />
          </span>
        )}
      </div>
      {error && <ErrorNotice message={error} />}
    </Card>
    </div>
  );
}

export default function AccueilPage() {
  const { session } = useSession();
  const preselected = (useLocation().state as { modele?: string } | null)?.modele;
  const [tick, reload] = useTick();
  const stats = useAsync((signal) => api.getStats(signal), [tick]);
  const traces = useAsync((signal) => api.getTraces(signal), [tick]);
  const models = useAsync((signal) => api.getModels(signal));

  if (stats.error) return <ErrorNotice message={`Impossible de charger le tableau de bord : ${stats.error.message}`} />;
  if (!stats.data) return <PageLoader />;
  const d = stats.data;

  return (
    <>
      <PageHeader title={`Bonjour ${session?.email.split('@')[0] ?? ''}`} subtitle="Chaque appel IA a son reçu sur Kaspa" />
      <section className={s.hero}>
        <div className={s.heroMain}>
          <span className={s.heroLabel}>Coût IA tracé</span>
          <span className={s.heroValue}>{formatCost(d.totalCout)}</span>
          <span className={s.heroLabel}>{d.totalAppels} appel(s) · {d.txOnChain} transaction(s) on-chain</span>
        </div>
        <div className={s.heroSide}>
          <div className={s.heroRow}><span className={s.heroLabel}>Frais réseau Kaspa</span><strong>{formatKas(d.fraisReseauKas)}</strong></div>
          <span className={s.heroSmall}>Coûts estimés d'après les prix OpenRouter ou saisis, pas la facture officielle du fournisseur.</span>
        </div>
      </section>

      <section className={s.block}>
        <h2>Enveloppes par équipe <span className={s.muted}>· covenant simulé (V2 : enveloppe bloquée dans un contrat Kaspa)</span></h2>
        <div className={s.teams}>{d.equipes.map((t) => <TeamCard key={t.equipe} t={t} onSaved={reload} />)}</div>
      </section>

      <TraceForm initialModel={preselected} models={(models.data ?? []).map((m) => m.id)} onDone={(r, prompt) => { reload(); rememberLastTrace(r.txHash, prompt); }} />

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

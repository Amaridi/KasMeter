import { useMemo, useState, type FormEvent } from 'react';
import { Badge, type BadgeTone } from '@/components/ui/Badge/Badge';
import { Button } from '@/components/ui/Button/Button';
import { Card } from '@/components/ui/Card/Card';
import { ErrorNotice, PageLoader } from '@/components/ui/Feedback/Feedback';
import { Checkbox, Input, Select } from '@/components/ui/Field/Field';
import { ListRow } from '@/components/ui/ListRow/ListRow';
import { PageHeader } from '@/components/layout/PageHeader';
import { useAsync } from '@/hooks/useAsync';
import { api } from '@/api';
import type { ApiKey, KeyStatus } from '@/types/models';
import s from './ClesPage.module.css';

const PROVIDERS = ['Fournisseur 1', 'Fournisseur 2', 'Fournisseur 3', 'OpenRouter'] as const;
const OWNERS = ['Équipe Support', 'Équipe Produit', 'Client Acme'] as const;
const KEY_TONE: Record<KeyStatus, BadgeTone> = { active: 'info', warning: 'warn', inactive: 'neutral' };

export default function ClesPage() {
  const { data, error, loading } = useAsync((signal) => api.getKeys(signal));
  const [added, setAdded] = useState<ApiKey[]>([]);
  const [provider, setProvider] = useState<string>(PROVIDERS[0]);
  const [name, setName] = useState('');
  const [secret, setSecret] = useState('');
  const [owner, setOwner] = useState<string>(OWNERS[0]);
  const [budget, setBudget] = useState('');
  const [alertAt80, setAlertAt80] = useState(true);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const keys: ApiKey[] = useMemo(() => [...added, ...(data ?? [])], [added, data]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    setFailed(false);
    try {
      const key: ApiKey = await api.addKey({ provider, name, secret, owner, budgetEur: budget ? Number(budget) : null, alertAt80 });
      setAdded((a) => [key, ...a]);
      setName(''); setSecret(''); setBudget(''); // never keep the secret in memory longer than needed
    } catch { setFailed(true); } finally { setSaving(false); }
  };

  if (error) return <ErrorNotice message="Impossible de charger les clés." />;

  return (
    <>
      <PageHeader title="Clés API" subtitle="Ajoutez une clé fournisseur, rattachez-la à une équipe ou un client, fixez un budget." />
      <div className={s.cols}>
        <Card as="form" radius="lg" className={s.form} onSubmit={submit}>
          <h2>Nouvelle clé</h2>
          <fieldset className={s.providers}>
            <legend>Fournisseur</legend>
            <div className={s.grid}>
              {PROVIDERS.map((p) => (
                <button key={p} type="button" aria-pressed={p === provider} className={p === provider ? s.pOn : s.pOff} onClick={() => setProvider(p)}>{p}</button>
              ))}
            </div>
          </fieldset>
          <Input label="Nom de la clé" placeholder="ex. Assistant support — prod" required value={name} onChange={(e) => setName(e.target.value)} />
          <Input label="Clé secrète" type="password" autoComplete="off" required placeholder="Collez la clé ici" hint="Chiffrée à l'enregistrement, jamais réaffichée en entier." value={secret} onChange={(e) => setSecret(e.target.value)} />
          <div className={s.two}>
            <Select label="Rattachée à" options={OWNERS} value={owner} onChange={(e) => setOwner(e.target.value)} />
            <Input label="Budget mensuel (€)" inputMode="numeric" placeholder="500" value={budget} onChange={(e) => setBudget(e.target.value.replace(/\D/g, ''))} />
          </div>
          <Checkbox label="Me prévenir à 80 % du budget" checked={alertAt80} onChange={(e) => setAlertAt80(e.target.checked)} />
          {failed && <ErrorNotice message="Ajout impossible. Réessayez." />}
          <div className={s.actions}>
            <Button type="submit" size="lg" disabled={saving}>Ajouter la clé</Button>
            <Button variant="soft" size="lg">Tester la connexion</Button>
          </div>
        </Card>
        <Card radius="lg" className={s.saved}>
          <h2>Clés enregistrées</h2>
          {loading ? <PageLoader /> : (
            <ul className={s.list}>
              {keys.map((k) => <ListRow key={k.id} initial={k.initial} title={k.name} meta={k.meta} trailing={<Badge tone={KEY_TONE[k.status]}>{k.label}</Badge>} />)}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}

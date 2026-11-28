import { memo, useMemo } from 'react';
import { Button } from '@/components/ui/Button/Button';
import { Card } from '@/components/ui/Card/Card';
import { ProgressBar } from '@/components/ui/ProgressBar/ProgressBar';
import { ErrorNotice, PageLoader } from '@/components/ui/Feedback/Feedback';
import { StackedBars } from '@/components/charts/StackedBars/StackedBars';
import { PageHeader } from '@/components/layout/PageHeader';
import { useAsync } from '@/hooks/useAsync';
import { api } from '@/api';
import { formatEur, formatTokens } from '@/utils/format';
import type { Team } from '@/types/models';
import s from './AccueilPage.module.css';

const HOT = 90;

const TeamCard = memo(function TeamCard({ t }: { t: Team }) {
  const hot = t.budgetPct >= HOT;
  return (
    <Card as="div" className={s.team}>
      <div className={s.teamName}><span className={s.dot} style={{ background: t.color }} />{t.name}</div>
      <span className={s.teamEur}>{formatEur(t.eur, 0)}</span>
      <span className={s.muted}>{formatTokens(t.tokens)} tokens · {t.members}</span>
      <ProgressBar value={t.budgetPct} label={`Budget ${t.name}`} tone={hot ? 'alert' : 'blue'} height={6} />
      <span className={hot ? s.pctHot : s.pct}>{t.budgetPct} % du budget équipe</span>
    </Card>
  );
});

export default function AccueilPage() {
  const { data, error, loading } = useAsync((signal) => api.getDashboard(signal));
  const colors: string[] = useMemo(() => data?.teams.map((t) => t.color) ?? [], [data]);
  const weights: number[] = useMemo(() => data?.teams.map((t) => t.eur) ?? [], [data]);

  if (error) return <ErrorNotice message="Impossible de charger le tableau de bord." />;
  if (loading || !data) return <PageLoader />;

  return (
    <>
      <PageHeader
        title={`Bonjour ${data.user}`}
        subtitle={`${data.month} · données d'exemple`}
        actions={<><Button variant="outline">Ce mois-ci</Button><Button>Exporter</Button></>}
      />
      <section className={s.hero}>
        <div className={s.heroMain}>
          <span className={s.heroLabel}>Dépense IA ce mois</span>
          <span className={s.heroValue}>{formatEur(data.spendEur)}</span>
          <span className={s.heroLabel}>{formatTokens(data.tokens)} tokens · +{data.deltaPct} % par rapport à octobre</span>
        </div>
        <div className={s.heroSide}>
          <div className={s.heroRow}><span className={s.heroLabel}>Budget mensuel</span><strong>{formatEur(data.budgetEur, 0)}</strong></div>
          <ProgressBar value={data.consumedPct} label="Budget mensuel consommé" tone="onBlue" />
          <span className={s.heroSmall}>{data.consumedPct} % consommé · fin de mois estimée à {formatEur(data.forecastEur, 0)}</span>
        </div>
      </section>

      <section className={s.block}>
        <h2>Par équipe</h2>
        <div className={s.teams}>{data.teams.map((t) => <TeamCard key={t.id} t={t} />)}</div>
      </section>

      <Card>
        <div className={s.chartHead}>
          <h2>Consommation par équipe</h2>
          <ul className={s.legend}>{data.teams.map((t) => <li key={t.id}><span className={s.sq} style={{ background: t.color }} />{t.name}</li>)}</ul>
        </div>
        <StackedBars values={data.dailyUsage} colors={colors} weights={weights} label="Consommation quotidienne par équipe" />
        <div className={s.axis}><span>1 nov.</span><span>14 nov.</span><span>28 nov.</span></div>
      </Card>
    </>
  );
}

const eur = (min: number, max: number) => new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', minimumFractionDigits: min, maximumFractionDigits: max });
const eur0 = eur(0, 0), eur2 = eur(2, 2), eur4 = eur(4, 4);
const nf = new Intl.NumberFormat('fr-FR');
const nf1 = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 });

export const formatEur = (v: number, digits: 0 | 2 | 4 = 2) => (digits === 0 ? eur0 : digits === 4 ? eur4 : eur2).format(v);
export const formatInt = (v: number) => nf.format(v);
export const formatTokens = (v: number) => (v >= 1e6 ? `${nf1.format(v / 1e6)} M` : nf.format(v));
const nfS = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 });
export const formatSeconds = (v: number) => `${nfS.format(v)} s`;
export const formatDelta = (pct: number) => (pct === 0 ? '=' : `${pct < 0 ? '−' : '+'}${Math.abs(pct)} %`);

const eur = (min: number, max: number) => new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', minimumFractionDigits: min, maximumFractionDigits: max });
const eur0 = eur(0, 0), eur2 = eur(2, 2), eur4 = eur(4, 4);
const nf = new Intl.NumberFormat('fr-FR');
const kas = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 6 });
const dt = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', second: '2-digit' });

export const formatEur = (v: number, digits: 0 | 2 | 4 = 2) => (digits === 0 ? eur0 : digits === 4 ? eur4 : eur2).format(v);
/** 4 décimales sous 1 € (coûts d'appels), 2 au-delà ; « < 0,0001 € » plutôt qu'un faux zéro. */
export const formatCost = (v: number) => (v > 0 && v < 0.0001 ? '< 0,0001 €' : formatEur(v, v < 1 ? 4 : 2));
export const formatInt = (v: number) => nf.format(v);
// Le SDK Kaspa renvoie les montants avec des séparateurs de milliers ("4,999.99") : on les retire avant conversion.
export const formatKas = (v: number | string) => `${kas.format(typeof v === "string" ? Number(v.replace(/,/g, "")) : v)} KAS`;
export const formatDate = (iso: string) => dt.format(new Date(iso));
export const shortHash = (h: string) => (h.length > 20 ? `${h.slice(0, 10)}…${h.slice(-6)}` : h);

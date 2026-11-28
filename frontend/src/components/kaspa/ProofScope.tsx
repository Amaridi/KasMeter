import { Card } from '../ui/Card/Card';
import s from './ProofScope.module.css';

/** Ce que le reçu Kaspa prouve ou non, dit franchement (docs/cadrage.md). Texte produit, aucune donnée chiffrée. */
export function ProofScope() {
  return (
    <Card className={s.scope}>
      <h2>Ce que le reçu prouve, et ce qu'il ne prouve pas</h2>
      <div className={s.cols}>
        <div>
          <h3>Prouvé</h3>
          <ul>
            <li>En mode LIVE, un reçu horodaté par appel écrit sur Kaspa : personne, pas même KasTrace, ne peut réécrire l'historique. En simulation, aucun reçu n'est écrit on-chain.</li>
            <li>Seules des empreintes SHA-256 sont publiées : le prompt n'est jamais on-chain.</li>
            <li>Un tiers recalcule l'empreinte d'un prompt et la compare à la chaîne.</li>
            <li>Chaque ligne de facture renvoie à son reçu dans l'explorateur.</li>
          </ul>
        </div>
        <div>
          <h3>Non prouvé</h3>
          <ul>
            <li>Que le service ait dit vrai au moment de l'appel : le reçu fige l'historique, pas la sincérité de départ.</li>
            <li>Les usages hors KasTrace.</li>
            <li>Ce que le fournisseur fait ensuite des données.</li>
            <li>Le coût est une estimation (prix OpenRouter), pas la facture officielle du fournisseur.</li>
          </ul>
        </div>
      </div>
      <p className={s.road}>Roadmap : passerelle <code>base_url</code> avec tokens réels, empreinte des documents et des sources, tableau de bord client.</p>
    </Card>
  );
}

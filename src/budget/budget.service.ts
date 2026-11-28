import { Injectable } from '@nestjs/common';
import { MOCK_STATS } from '../common/mocks';

/**
 * Simulation d'un covenant Kaspa (Toccata) : un budget par équipe.
 * TODO B3 : budgets en mémoire (juridique 50 €, compta 30 €, conseil 20 €, défaut 10 €),
 * checkBudget() → 403 si dépassé, consume(), setBudget().
 */
@Injectable()
export class BudgetService {
  checkBudget(_equipe: string, _cout: number): void {}

  consume(_equipe: string, _cout: number): void {}

  setBudget(_equipe: string, _montant: number) {
    return this.teams();
  }

  teams() {
    return MOCK_STATS.equipes.map(({ appels: _a, ...t }) => t);
  }
}

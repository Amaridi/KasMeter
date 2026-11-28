import { ForbiddenException, Injectable } from '@nestjs/common';

/**
 * Simulation d'un covenant Kaspa (Toccata) : un budget par équipe.
 * En production, la règle serait portée par l'UTXO du budget (covenant Silverscript)
 * et la blockchain refuserait elle-même la dépense.
 */
@Injectable()
export class BudgetService {
  private readonly budgets = new Map<string, number>([
    ['juridique', 50],
    ['compta', 30],
    ['conseil', 20],
  ]);
  private readonly spent = new Map<string, number>();
  readonly defaultBudget = 10;

  budgetOf(equipe: string) {
    return this.budgets.get(equipe) ?? this.defaultBudget;
  }

  spentOf(equipe: string) {
    return this.spent.get(equipe) ?? 0;
  }

  checkBudget(equipe: string, cout: number) {
    const reste = this.budgetOf(equipe) - this.spentOf(equipe);
    if (cout > reste) {
      throw new ForbiddenException(
        `Budget dépassé pour l'équipe "${equipe}" : coût ${cout.toFixed(4)} € > reste ${reste.toFixed(4)} € (covenant simulé)`,
      );
    }
  }

  consume(equipe: string, cout: number) {
    this.spent.set(equipe, this.spentOf(equipe) + cout);
  }

  setBudget(equipe: string, montant: number) {
    this.budgets.set(equipe, montant);
    return this.teams();
  }

  teams() {
    const names = new Set([...this.budgets.keys(), ...this.spent.keys()]);
    return [...names].map((equipe) => ({
      equipe,
      budget: this.budgetOf(equipe),
      consomme: this.spentOf(equipe),
      reste: this.budgetOf(equipe) - this.spentOf(equipe),
    }));
  }
}

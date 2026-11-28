/**
 * Réponses factices conformes au contrat d'API (docs/plan.md, section 3).
 * Reste uniquement la liste des modèles, remplacée par OpenRouter en B4 (fichier à supprimer alors).
 */
export const MOCK_MODELS = [
  {
    id: 'anthropic/claude-sonnet-5.5',
    name: 'Anthropic: Claude Sonnet 5.5',
    provider: 'anthropic',
    contextLength: 1000000,
    inputPerMTok: 2.58,
    outputPerMTok: 12.9,
    coutAppelType: 0.009,
  },
];

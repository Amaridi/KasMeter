import { Injectable, Logger } from '@nestjs/common';

export interface ModelPrice {
  id: string;
  name: string;
  provider: string;
  contextLength: number;
  inputPerMTok: number; // € par million de tokens
  outputPerMTok: number;
  coutAppelType: number; // € pour un appel type (1 000 tokens in, 500 out)
}

const PROVIDERS = ['anthropic', 'openai', 'google', 'mistralai', 'meta-llama', 'deepseek', 'qwen'];

/** Prix des modèles, en direct depuis l'API publique OpenRouter (cache 1h). */
@Injectable()
export class ModelsService {
  private readonly log = new Logger(ModelsService.name);
  private readonly usdEur = Number(process.env.USD_EUR ?? 0.86);
  private cache: { at: number; models: ModelPrice[] } | null = null;

  async list(): Promise<ModelPrice[]> {
    if (this.cache && Date.now() - this.cache.at < 3600_000) return this.cache.models;
    try {
      const res = await fetch('https://openrouter.ai/api/v1/models');
      const { data } = (await res.json()) as { data: any[] };
      const models = data
        .filter((m) => PROVIDERS.includes(m.id.split('/')[0]) && !m.id.includes(':') && Number(m.pricing?.prompt) > 0)
        .map((m) => this.toPrice(m))
        .sort((a, b) => a.coutAppelType - b.coutAppelType);
      this.cache = { at: Date.now(), models };
      return models;
    } catch (e) {
      this.log.warn(`OpenRouter injoignable : ${e}`);
      return this.cache?.models ?? [];
    }
  }

  async find(id: string) {
    return (await this.list()).find((m) => m.id === id);
  }

  /** Estimation : ~4 caractères par token, 500 tokens de réponse. */
  async estimate(modele: string, prompt: string): Promise<number | null> {
    const m = await this.find(modele);
    if (!m) return null;
    const tokensIn = Math.ceil(prompt.length / 4);
    return (tokensIn * m.inputPerMTok + 500 * m.outputPerMTok) / 1e6;
  }

  private toPrice(m: any): ModelPrice {
    const inP = Number(m.pricing.prompt) * 1e6 * this.usdEur;
    const outP = Number(m.pricing.completion) * 1e6 * this.usdEur;
    return {
      id: m.id,
      name: m.name,
      provider: m.id.split('/')[0],
      contextLength: m.context_length,
      inputPerMTok: inP,
      outputPerMTok: outP,
      coutAppelType: (1000 * inP + 500 * outP) / 1e6,
    };
  }
}

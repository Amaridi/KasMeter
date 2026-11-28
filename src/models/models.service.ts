import { Injectable } from '@nestjs/common';
import { MOCK_MODELS } from '../common/mocks';

export interface ModelPrice {
  id: string;
  name: string;
  provider: string;
  contextLength: number;
  inputPerMTok: number; // € par million de tokens
  outputPerMTok: number;
  coutAppelType: number; // € pour 1 000 tokens in + 500 out
}

/**
 * Prix des modèles IA.
 * TODO B4 : GET https://openrouter.ai/api/v1/models (public), cache 1 h,
 * filtre fournisseurs, conversion USD_EUR, tri par coutAppelType ; estimate().
 */
@Injectable()
export class ModelsService {
  async list(): Promise<ModelPrice[]> {
    return MOCK_MODELS;
  }

  async estimate(_modele: string, _prompt: string): Promise<number | null> {
    return null;
  }
}

import type { ApiClient } from './client';

/** Erreur portant le `message` renvoyé par NestJS (peut être un tableau en cas de validation). */
export class ApiError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, { ...init, headers: { 'content-type': 'application/json', ...init?.headers } });
  const body: unknown = await res.json().catch(() => null);
  if (!res.ok) {
    const m = (body as { message?: string | string[] } | null)?.message;
    throw new ApiError(res.status, Array.isArray(m) ? m.join(', ') : m ?? `Erreur ${res.status}`);
  }
  return body as T;
}
const get = <T,>(path: string, signal?: AbortSignal) => request<T>(path, { signal });
const put = <T,>(path: string, data: unknown) => request<T>(path, { method: 'PUT', body: JSON.stringify(data) });
const post = <T,>(path: string, data: unknown) => request<T>(path, { method: 'POST', body: JSON.stringify(data) });

/** Appels relatifs : en dev, Vite les proxifie vers le back (vite.config.ts). */
export const httpClient: ApiClient = {
  login: async (email) => ({ email }),
  getStatus: (s) => get('/kaspa/status', s),
  getStats: (s) => get('/stats', s),
  getTraces: (s) => get('/traces', s),
  getAudit: (dossier, s) => get(`/audit/${encodeURIComponent(dossier)}`, s),
  getModels: (s) => get('/models', s),
  getInvoice: (client, s) => get(`/invoice/${encodeURIComponent(client)}`, s),
  traceCall: (input) => post('/ai-call', input),
  setBudget: (equipe, montant) => put(`/budget/${encodeURIComponent(equipe)}`, { montant }),
  verifyTrace: (txHash) => get(`/verify/trace/${encodeURIComponent(txHash)}`),
  verifyInvoice: (client) => get(`/verify/invoice/${encodeURIComponent(client)}`),
  tamper: (txHash, cout) => post(`/demo/tamper/${encodeURIComponent(txHash)}`, { cout }),
  getDocument: (sha256, s) => get(`/documents/${encodeURIComponent(sha256)}`, s),
  verify: (txHash, prompt) => post('/verify', { txHash, prompt }),
};

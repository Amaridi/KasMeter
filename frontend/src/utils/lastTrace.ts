/** Dernier appel tracé, pour pré-remplir « Vérifier une trace » sur la page Suivi. */
const KEY = 'kastrace.lastTrace';

export function rememberLastTrace(txHash: string, prompt: string) {
  try { sessionStorage.setItem(KEY, JSON.stringify({ txHash, prompt })); } catch { /* stockage indisponible */ }
}

export function readLastTrace(): { txHash: string; prompt: string } {
  try {
    const v: unknown = JSON.parse(sessionStorage.getItem(KEY) ?? 'null');
    if (v && typeof (v as { txHash: unknown }).txHash === 'string') return v as { txHash: string; prompt: string };
  } catch { /* ignore */ }
  return { txHash: '', prompt: '' };
}

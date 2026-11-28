import type { DocumentRef } from '@/types/models';

/** SHA-256 hex d'un fichier, calculé dans le navigateur : le contenu ne quitte jamais le poste. */
export function hashFile(file: File): Promise<DocumentRef> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader(); // File.arrayBuffer() absent des vieux Safari
    reader.onerror = () => reject(reader.error ?? new Error('Lecture du fichier impossible'));
    reader.onload = async () => {
      try {
        const digest = await crypto.subtle.digest('SHA-256', reader.result as ArrayBuffer);
        resolve({ nom: file.name, sha256: [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('') });
      } catch (e) { reject(e); }
    };
    reader.readAsArrayBuffer(file);
  });
}

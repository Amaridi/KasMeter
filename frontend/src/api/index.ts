import { httpClient } from './httpClient';
import { mockClient } from './mockClient';

/** `VITE_MOCK=1 npm run dev` pour travailler sans back ; sinon le vrai back via le proxy Vite. */
export const api = import.meta.env.VITE_MOCK === '1' ? mockClient : httpClient;
export { ApiError } from './httpClient';

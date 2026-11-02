import { get, set, del } from 'idb-keyval';
import type { Category, Comment, DocMeta } from './types';

export interface Persisted {
  docs: DocMeta[];
  comments: Comment[];
  categories: Category[];
  activeDocId?: string | null;
}

const STATE_KEY = 'pdfreview:state';
const pdfKey = (id: string) => `pdfreview:pdf:${id}`;

export const loadState = () => get<Persisted>(STATE_KEY);
export const saveState = (s: Persisted) => set(STATE_KEY, s);
export const savePdf = (id: string, data: ArrayBuffer) => set(pdfKey(id), data);
export const loadPdf = (id: string) => get<ArrayBuffer>(pdfKey(id));
export const deletePdf = (id: string) => del(pdfKey(id));

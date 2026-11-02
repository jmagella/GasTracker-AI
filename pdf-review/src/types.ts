export type Scope = 'general' | 'page' | 'object';

export interface Category {
  id: string;
  name: string;
  color: string;
}

export interface Comment {
  id: string;
  docId: string;
  scope: Scope;
  page?: number; // 1-based; page + object scopes
  x?: number; // normalized 0..1 within page; object scope
  y?: number;
  categoryId: string;
  text: string;
  status: 'open' | 'resolved';
  createdAt: number;
  updatedAt: number;
}

export interface DocMeta {
  id: string;
  name: string;
  pages: number;
  addedAt: number;
}

export const DEFAULT_CATEGORIES: Category[] = [
  { id: 'priority', name: 'Priority', color: '#e5383b' },
  { id: 'code', name: 'Code Compliance', color: '#f77f00' },
  { id: 'design', name: 'Design Issue', color: '#7b2cbf' },
  { id: 'drafting', name: 'Drafting', color: '#1d7ad9' },
  { id: 'general', name: 'General', color: '#6c757d' },
];

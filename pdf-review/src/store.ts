import { create } from 'zustand';
import { DEFAULT_CATEGORIES, type Category, type Comment, type DocMeta, type Scope } from './types';
import { loadState, saveState, savePdf, deletePdf } from './db';

const uid = () => crypto.randomUUID();

interface State {
  ready: boolean;
  docs: DocMeta[];
  comments: Comment[];
  categories: Category[];
  activeDocId: string | null;
  selectedId: string | null;
  activeCategoryId: string;
  filterCategory: string | null;
  currentPage: number;

  init: () => Promise<void>;
  importPdf: (file: File, pages: number) => Promise<string>;
  removeDoc: (id: string) => Promise<void>;
  openDoc: (id: string) => void;
  setPage: (p: number) => void;
  select: (id: string | null) => void;
  setActiveCategory: (id: string) => void;
  setFilter: (id: string | null) => void;
  addComment: (c: { scope: Scope; page?: number; x?: number; y?: number }) => string;
  updateComment: (id: string, patch: Partial<Comment>) => void;
  deleteComment: (id: string) => void;
  addCategory: (name: string, color: string) => void;
  updateCategory: (id: string, patch: Partial<Category>) => void;
  deleteCategory: (id: string) => void;
  exportJson: () => string;
  importJson: (json: string) => void;
}

export const useStore = create<State>((set, get) => ({
  ready: false,
  docs: [],
  comments: [],
  categories: DEFAULT_CATEGORIES,
  activeDocId: null,
  selectedId: null,
  activeCategoryId: 'general',
  filterCategory: null,
  currentPage: 1,

  init: async () => {
    const s = await loadState().catch(() => undefined);
    if (s) set({
      docs: s.docs,
      comments: s.comments,
      categories: s.categories,
      activeDocId: s.docs.some((d) => d.id === s.activeDocId) ? s.activeDocId : null,
    });
    set({ ready: true });
  },

  importPdf: async (file, pages) => {
    const id = uid();
    await savePdf(id, await file.arrayBuffer());
    set((st) => ({
      docs: [...st.docs, { id, name: file.name, pages, addedAt: Date.now() }],
      activeDocId: id,
      currentPage: 1,
      selectedId: null,
    }));
    return id;
  },

  removeDoc: async (id) => {
    await deletePdf(id);
    set((st) => ({
      docs: st.docs.filter((d) => d.id !== id),
      comments: st.comments.filter((c) => c.docId !== id),
      activeDocId: st.activeDocId === id ? null : st.activeDocId,
    }));
  },

  openDoc: (id) => set({ activeDocId: id, currentPage: 1, selectedId: null }),
  setPage: (p) => set({ currentPage: p }),
  select: (id) => set({ selectedId: id }),
  setActiveCategory: (id) => set({ activeCategoryId: id }),
  setFilter: (id) => set({ filterCategory: id }),

  addComment: ({ scope, page, x, y }) => {
    const { activeDocId, activeCategoryId } = get();
    if (!activeDocId) return '';
    const now = Date.now();
    const c: Comment = {
      id: uid(),
      docId: activeDocId,
      scope,
      page,
      x,
      y,
      categoryId: activeCategoryId,
      text: '',
      status: 'open',
      createdAt: now,
      updatedAt: now,
    };
    set((st) => ({ comments: [...st.comments, c], selectedId: c.id }));
    return c.id;
  },

  updateComment: (id, patch) =>
    set((st) => ({
      comments: st.comments.map((c) => (c.id === id ? { ...c, ...patch, updatedAt: Date.now() } : c)),
    })),

  deleteComment: (id) =>
    set((st) => ({
      comments: st.comments.filter((c) => c.id !== id),
      selectedId: st.selectedId === id ? null : st.selectedId,
    })),

  addCategory: (name, color) =>
    set((st) => ({ categories: [...st.categories, { id: uid(), name, color }] })),
  updateCategory: (id, patch) =>
    set((st) => ({ categories: st.categories.map((c) => (c.id === id ? { ...c, ...patch } : c)) })),
  deleteCategory: (id) =>
    set((st) => {
      if (st.categories.length <= 1) return st;
      const fallback = st.categories.find((c) => c.id !== id)!.id;
      return {
        categories: st.categories.filter((c) => c.id !== id),
        comments: st.comments.map((c) => (c.categoryId === id ? { ...c, categoryId: fallback } : c)),
        activeCategoryId: st.activeCategoryId === id ? fallback : st.activeCategoryId,
        filterCategory: st.filterCategory === id ? null : st.filterCategory,
      };
    }),

  exportJson: () => {
    const { docs, comments, categories } = get();
    return JSON.stringify({ version: 1, docs, comments, categories }, null, 2);
  },
  importJson: (json) => {
    const d = JSON.parse(json);
    set((st) => ({
      categories: d.categories ?? st.categories,
      comments: [...st.comments.filter((c) => !d.comments?.some((n: Comment) => n.id === c.id)), ...(d.comments ?? [])],
    }));
  },
}));

// Autosave (debounced) once loaded.
let timer: ReturnType<typeof setTimeout> | undefined;
useStore.subscribe((s, prev) => {
  if (!s.ready) return;
  if (
    s.docs === prev.docs &&
    s.comments === prev.comments &&
    s.categories === prev.categories &&
    s.activeDocId === prev.activeDocId
  )
    return;
  clearTimeout(timer);
  timer = setTimeout(() => saveState({ docs: s.docs, comments: s.comments, categories: s.categories, activeDocId: s.activeDocId }), 300);
});

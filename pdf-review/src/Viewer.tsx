import { useEffect, useMemo, useRef, useState } from 'react';
import { loadPdf } from './db';
import { openPdf, type PDFDocumentProxy } from './pdf';
import { useStore } from './store';
import PageView from './PageView';

export default function Viewer() {
  const { activeDocId, docs, currentPage, setPage, comments, categories, activeCategoryId, setActiveCategory } =
    useStore();
  const doc = docs.find((d) => d.id === activeDocId);
  const [pdf, setPdf] = useState<PDFDocumentProxy | null>(null);
  const [scale, setScale] = useState(1.2);
  const [pinMode, setPinMode] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);
  const scrollingFromObserver = useRef(false);

  useEffect(() => {
    setPdf(null);
    if (!activeDocId) return;
    let dead = false;
    loadPdf(activeDocId).then((buf) => buf && openPdf(buf)).then((p) => !dead && p && setPdf(p));
    return () => {
      dead = true;
    };
  }, [activeDocId]);

  // Object-comment numbering per document, in creation order.
  const pinNumbers = useMemo(() => {
    const m = new Map<string, number>();
    comments
      .filter((c) => c.docId === activeDocId && c.scope === 'object')
      .sort((a, b) => a.createdAt - b.createdAt)
      .forEach((c, i) => m.set(c.id, i + 1));
    return m;
  }, [comments, activeDocId]);

  // Track the page nearest the top of the scroller.
  const onScroll = () => {
    const root = scroller.current;
    if (!root) return;
    const top = root.getBoundingClientRect().top;
    let best = 1;
    let bestDist = Infinity;
    root.querySelectorAll<HTMLElement>('.page').forEach((el) => {
      const d = Math.abs(el.getBoundingClientRect().top - top - 8);
      if (d < bestDist) {
        bestDist = d;
        best = Number(el.dataset.page);
      }
    });
    if (best !== useStore.getState().currentPage) {
      scrollingFromObserver.current = true;
      setPage(best);
    }
  };

  const goTo = (p: number) => {
    if (!doc) return;
    const n = Math.max(1, Math.min(doc.pages, p));
    setPage(n);
    scroller.current?.querySelector(`[data-page="${n}"]`)?.scrollIntoView({ block: 'start' });
  };

  // Scroll when the sidebar changes the page (not when the scroll itself did).
  useEffect(() => {
    if (scrollingFromObserver.current) {
      scrollingFromObserver.current = false;
      return;
    }
    scroller.current?.querySelector(`[data-page="${currentPage}"]`)?.scrollIntoView({ block: 'start' });
  }, [currentPage, pdf]);

  // Jump to a selected comment's page.
  useEffect(
    () =>
      useStore.subscribe((s, prev) => {
        if (s.selectedId && s.selectedId !== prev.selectedId) {
          const c = s.comments.find((k) => k.id === s.selectedId);
          if (c?.page && c.page !== s.currentPage) setPage(c.page);
        }
      }),
    [setPage],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPinMode(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  if (!doc) return <div className="empty">Open or drop a PDF to begin.</div>;

  return (
    <div className="viewer">
      <div className="toolbar">
        <button onClick={() => goTo(currentPage - 1)}>‹</button>
        <input
          className="page-input"
          type="number"
          value={currentPage}
          min={1}
          max={doc.pages}
          onChange={(e) => goTo(Number(e.target.value))}
        />
        <span>/ {doc.pages}</span>
        <button onClick={() => goTo(currentPage + 1)}>›</button>
        <span className="sep" />
        <button onClick={() => setScale((s) => Math.max(0.4, +(s - 0.2).toFixed(2)))}>−</button>
        <span>{Math.round(scale * 100)}%</span>
        <button onClick={() => setScale((s) => Math.min(4, +(s + 0.2).toFixed(2)))}>+</button>
        <span className="sep" />
        <button className={pinMode ? 'active' : ''} onClick={() => setPinMode((v) => !v)}>
          📍 Place pin
        </button>
        <select value={activeCategoryId} onChange={(e) => setActiveCategory(e.target.value)}>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <span
          className="swatch"
          style={{ background: categories.find((c) => c.id === activeCategoryId)?.color }}
        />
      </div>
      <div className="scroller" ref={scroller} onScroll={onScroll}>
        {pdf &&
          Array.from({ length: doc.pages }, (_, i) => (
            <PageView
              key={i + 1}
              pdf={pdf}
              pageNum={i + 1}
              scale={scale}
              pinMode={pinMode}
              onPlaced={() => setPinMode(false)}
              pinNumbers={pinNumbers}
            />
          ))}
      </div>
    </div>
  );
}

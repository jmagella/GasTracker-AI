import { useEffect, useRef, useState } from 'react';
import type { PDFDocumentProxy } from './pdf';
import { useStore } from './store';

interface Props {
  pdf: PDFDocumentProxy;
  pageNum: number;
  scale: number;
  pinMode: boolean;
  onPlaced: () => void;
  pinNumbers: Map<string, number>;
}

export default function PageView({ pdf, pageNum, scale, pinMode, onPlaced, pinNumbers }: Props) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [size, setSize] = useState({ w: 612 * scale, h: 792 * scale });
  const [visible, setVisible] = useState(false);

  const { comments, categories, activeDocId, selectedId, select, addComment } = useStore();
  const pins = comments.filter(
    (c) => c.docId === activeDocId && c.scope === 'object' && c.page === pageNum,
  );

  // Size placeholder before rendering so scroll height is stable.
  useEffect(() => {
    let cancelled = false;
    pdf.getPage(pageNum).then((p) => {
      if (cancelled) return;
      const v = p.getViewport({ scale });
      setSize({ w: v.width, h: v.height });
    });
    return () => {
      cancelled = true;
    };
  }, [pdf, pageNum, scale]);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { rootMargin: '600px 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!visible) return;
    let task: { cancel: () => void } | undefined;
    let cancelled = false;
    (async () => {
      const page = await pdf.getPage(pageNum);
      if (cancelled) return;
      const dpr = window.devicePixelRatio || 1;
      const vp = page.getViewport({ scale: scale * dpr });
      const canvas = canvasRef.current!;
      canvas.width = vp.width;
      canvas.height = vp.height;
      const t = page.render({ canvasContext: canvas.getContext('2d')!, viewport: vp });
      task = t;
      await t.promise.catch(() => {});
    })();
    return () => {
      cancelled = true;
      task?.cancel();
    };
  }, [visible, pdf, pageNum, scale]);

  const onClick = (e: React.MouseEvent) => {
    if (!pinMode) return;
    const r = e.currentTarget.getBoundingClientRect();
    addComment({ scope: 'object', page: pageNum, x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height });
    onPlaced();
  };

  return (
    <div ref={wrapRef} data-page={pageNum} className="page" style={{ width: size.w, height: size.h }}>
      <canvas ref={canvasRef} style={{ width: size.w, height: size.h }} />
      <div className={`overlay ${pinMode ? 'pin-mode' : ''}`} onClick={onClick}>
        {pins.map((c) => {
          const color = categories.find((k) => k.id === c.categoryId)?.color ?? '#666';
          const sel = c.id === selectedId;
          return (
            <div
              key={c.id}
              className={`pin ${sel ? 'selected' : ''}`}
              style={{ left: `${(c.x ?? 0) * 100}%`, top: `${(c.y ?? 0) * 100}%` }}
              onClick={(e) => {
                e.stopPropagation();
                select(c.id);
              }}
            >
              <span className="pin-dot" style={{ background: color }}>
                {pinNumbers.get(c.id)}
              </span>
              <span className="pin-label" style={{ borderColor: color }}>
                {c.text || <em>New comment…</em>}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

import { useEffect, useRef, useState } from 'react';
import { useStore } from './store';
import type { Comment } from './types';

function Card({ c, num }: { c: Comment; num?: number }) {
  const { categories, selectedId, select, updateComment, deleteComment } = useStore();
  const cat = categories.find((k) => k.id === c.categoryId);
  const sel = selectedId === c.id;
  const ta = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (sel) {
      ta.current?.focus();
      ta.current?.closest('.card')?.scrollIntoView({ block: 'nearest' });
    }
  }, [sel]);

  return (
    <div
      className={`card ${sel ? 'selected' : ''} ${c.status}`}
      style={{ borderLeftColor: cat?.color }}
      onClick={() => select(c.id)}
    >
      <div className="card-head">
        {num !== undefined && (
          <span className="pin-dot small" style={{ background: cat?.color }}>
            {num}
          </span>
        )}
        <span className="scope">
          {c.scope === 'general' ? 'General' : c.scope === 'page' ? `Page ${c.page}` : `Page ${c.page} · pin`}
        </span>
        {sel && (
          <select
            value={c.categoryId}
            onChange={(e) => updateComment(c.id, { categoryId: e.target.value })}
            onClick={(e) => e.stopPropagation()}
          >
            {categories.map((k) => (
              <option key={k.id} value={k.id}>
                {k.name}
              </option>
            ))}
          </select>
        )}
        {!sel && <span className="cat-name">{cat?.name}</span>}
      </div>
      {sel ? (
        <>
          <textarea
            ref={ta}
            value={c.text}
            placeholder="Write your comment…"
            rows={4}
            onChange={(e) => updateComment(c.id, { text: e.target.value })}
          />
          <div className="card-actions">
            <button
              onClick={(e) => {
                e.stopPropagation();
                updateComment(c.id, { status: c.status === 'open' ? 'resolved' : 'open' });
              }}
            >
              {c.status === 'open' ? '✓ Resolve' : '↺ Reopen'}
            </button>
            <button
              className="danger"
              onClick={(e) => {
                e.stopPropagation();
                deleteComment(c.id);
              }}
            >
              Delete
            </button>
          </div>
        </>
      ) : (
        <div className="card-text">{c.text || <em>Empty</em>}</div>
      )}
    </div>
  );
}

function Categories() {
  const { categories, addCategory, updateCategory, deleteCategory } = useStore();
  const [name, setName] = useState('');
  return (
    <div className="cat-manager">
      {categories.map((k) => (
        <div key={k.id} className="cat-row">
          <input type="color" value={k.color} onChange={(e) => updateCategory(k.id, { color: e.target.value })} />
          <input value={k.name} onChange={(e) => updateCategory(k.id, { name: e.target.value })} />
          <button onClick={() => deleteCategory(k.id)} title="Delete">
            ✕
          </button>
        </div>
      ))}
      <div className="cat-row">
        <input placeholder="New category…" value={name} onChange={(e) => setName(e.target.value)} />
        <button
          onClick={() => {
            if (name.trim()) {
              addCategory(name.trim(), '#2a9d8f');
              setName('');
            }
          }}
        >
          Add
        </button>
      </div>
    </div>
  );
}

export default function Sidebar() {
  const { comments, activeDocId, currentPage, categories, filterCategory, setFilter, addComment } = useStore();
  const [showCats, setShowCats] = useState(false);
  if (!activeDocId) return <aside className="sidebar" />;

  const all = comments
    .filter((c) => c.docId === activeDocId && (!filterCategory || c.categoryId === filterCategory))
    .sort((a, b) => a.createdAt - b.createdAt);
  const pinOrder = comments
    .filter((c) => c.docId === activeDocId && c.scope === 'object')
    .sort((a, b) => a.createdAt - b.createdAt)
    .map((c) => c.id);

  const general = all.filter((c) => c.scope === 'general');
  const paged = all.filter((c) => c.scope !== 'general');
  const pages = [...new Set(paged.map((c) => c.page!))].sort((a, b) => a - b);

  return (
    <aside className="sidebar">
      <div className="side-head">
        <div className="chips">
          <button className={!filterCategory ? 'chip on' : 'chip'} onClick={() => setFilter(null)}>
            All
          </button>
          {categories.map((k) => (
            <button
              key={k.id}
              className={filterCategory === k.id ? 'chip on' : 'chip'}
              style={{ borderColor: k.color, background: filterCategory === k.id ? k.color : undefined }}
              onClick={() => setFilter(filterCategory === k.id ? null : k.id)}
            >
              {k.name}
            </button>
          ))}
          <button className="chip" onClick={() => setShowCats((v) => !v)} title="Edit categories">
            ⚙
          </button>
        </div>
        {showCats && <Categories />}
        <div className="add-row">
          <button onClick={() => addComment({ scope: 'general' })}>+ General</button>
          <button onClick={() => addComment({ scope: 'page', page: currentPage })}>+ Page {currentPage}</button>
        </div>
      </div>
      <div className="side-list">
        <h4>General</h4>
        {general.length === 0 && <p className="hint">No document-wide comments.</p>}
        {general.map((c) => (
          <Card key={c.id} c={c} />
        ))}
        {pages.map((p) => (
          <div key={p}>
            <h4 className={p === currentPage ? 'current' : ''}>Page {p}</h4>
            {paged
              .filter((c) => c.page === p)
              .map((c) => (
                <Card key={c.id} c={c} num={c.scope === 'object' ? pinOrder.indexOf(c.id) + 1 : undefined} />
              ))}
          </div>
        ))}
        {pages.length === 0 && <p className="hint">Use “Place pin” in the toolbar, then click the drawing.</p>}
      </div>
    </aside>
  );
}

import { useEffect, useRef } from 'react';
import { openPdf } from './pdf';
import { useStore } from './store';
import Sidebar from './Sidebar';
import Viewer from './Viewer';

export default function App() {
  const { ready, init, docs, activeDocId, openDoc, removeDoc, importPdf, exportJson, importJson } = useStore();
  const fileRef = useRef<HTMLInputElement>(null);
  const jsonRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    init();
  }, [init]);

  const addFiles = async (files: FileList | File[]) => {
    for (const f of Array.from(files)) {
      if (!/\.pdf$/i.test(f.name)) continue;
      const pdf = await openPdf(await f.arrayBuffer());
      await importPdf(f, pdf.numPages);
    }
  };

  const download = () => {
    const url = URL.createObjectURL(new Blob([exportJson()], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'pdf-review-comments.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!ready) return <div className="empty">Loading…</div>;

  return (
    <div
      className="app"
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        addFiles(e.dataTransfer.files);
      }}
    >
      <header className="topbar">
        <strong>PDF Review</strong>
        <button onClick={() => fileRef.current?.click()}>Open PDF…</button>
        <select value={activeDocId ?? ''} onChange={(e) => openDoc(e.target.value)}>
          <option value="" disabled>
            Documents
          </option>
          {docs.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name} ({d.pages}p)
            </option>
          ))}
        </select>
        {activeDocId && (
          <button
            onClick={() => {
              if (confirm('Remove this document and its comments?')) removeDoc(activeDocId);
            }}
          >
            Remove
          </button>
        )}
        <span className="grow" />
        <button onClick={download}>Export comments</button>
        <button onClick={() => jsonRef.current?.click()}>Import comments</button>
        <input ref={fileRef} type="file" accept="application/pdf" multiple hidden onChange={(e) => e.target.files && addFiles(e.target.files)} />
        <input
          ref={jsonRef}
          type="file"
          accept="application/json"
          hidden
          onChange={async (e) => {
            const f = e.target.files?.[0];
            if (f) importJson(await f.text());
          }}
        />
      </header>
      <main className="main">
        <Viewer />
        <Sidebar />
      </main>
    </div>
  );
}

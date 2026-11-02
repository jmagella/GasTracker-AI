import * as pdfjs from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

export type { PDFDocumentProxy } from 'pdfjs-dist';
export const openPdf = (data: ArrayBuffer) =>
  // pdf.js transfers the buffer; pass a copy so the stored one stays usable.
  pdfjs.getDocument({ data: new Uint8Array(data.slice(0)) }).promise;

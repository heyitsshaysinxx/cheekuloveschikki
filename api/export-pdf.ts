import type { IncomingMessage, ServerResponse } from 'node:http';
import { PDFDocument } from 'pdf-lib';

/**
 * Maximum request payload allowed (10 MB safety cap; JPEG exports are kept < 4 MB for Vercel).
 */
const MAX_BODY_BYTES = 10 * 1024 * 1024;

/**
 * Converts high-resolution JPEG bytes into an in-memory, print-ready PDF document (300 DPI sizing).
 * No files or records are persisted to any database or storage bucket.
 */
export async function buildHighResPdfFromJpg(
  jpgBytes: Uint8Array,
  title = 'Cheeku Loves Chikki Photostrip'
): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  pdfDoc.setTitle(title);
  pdfDoc.setCreator('Cheeku Loves Chikki');
  pdfDoc.setProducer('Cheeku Loves Chikki On-Demand PDF Exporter');

  const embeddedJpg = await pdfDoc.embedJpg(jpgBytes);

  // Convert pixel dimensions to PDF points at 300 DPI (72 pt / 300 px)
  let pageWidth = (embeddedJpg.width / 300) * 72;
  let pageHeight = (embeddedJpg.height / 300) * 72;

  // Guard against PDF specification max page dimension (14,400 pt) on extra-long strips
  const MAX_PDF_DIM = 14000;
  if (pageWidth > MAX_PDF_DIM || pageHeight > MAX_PDF_DIM) {
    const ratio = Math.min(MAX_PDF_DIM / pageWidth, MAX_PDF_DIM / pageHeight);
    pageWidth *= ratio;
    pageHeight *= ratio;
  }

  const page = pdfDoc.addPage([pageWidth, pageHeight]);
  page.drawImage(embeddedJpg, {
    x: 0,
    y: 0,
    width: pageWidth,
    height: pageHeight,
  });

  return pdfDoc.save();
}

/**
 * Reads raw request body bytes from a Node HTTP IncomingMessage stream.
 */
async function readRawBody(req: IncomingMessage & { body?: unknown }): Promise<Buffer> {
  if (Buffer.isBuffer(req.body)) {
    return req.body;
  }

  const chunks: Buffer[] = [];
  let totalBytes = 0;

  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    totalBytes += buf.length;
    if (totalBytes > MAX_BODY_BYTES) {
      throw new Error('Image payload too large.');
    }
    chunks.push(buf);
  }

  return Buffer.concat(chunks);
}

/**
 * Sanitizes a download filename to prevent header injection.
 */
function sanitizePdfFilename(raw?: string | string[]): string {
  const value = Array.isArray(raw) ? raw[0] : raw;
  const cleaned = (value || 'CheekuLovesChikki-Photostrip.pdf').replace(/[^a-zA-Z0-9._-]/g, '_');
  return cleaned.toLowerCase().endsWith('.pdf') ? cleaned : `${cleaned}.pdf`;
}

/**
 * Shared HTTP handler used by both Vercel Serverless Functions (`/api/export-pdf`)
 * and the Vite dev server middleware. Converts an uploaded high-res JPEG into a PDF on demand.
 */
export async function handleExportPdfRequest(
  req: IncomingMessage & { body?: unknown },
  res: ServerResponse
): Promise<void> {
  if (req.method !== 'POST') {
    res.statusCode = 405;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: 'Method not allowed. Use POST.' }));
    return;
  }

  try {
    const contentType = String(req.headers['content-type'] || '').toLowerCase();
    let jpgBytes: Uint8Array;
    let filename = sanitizePdfFilename(req.headers['x-filename']);
    let title = 'Cheeku Loves Chikki Photostrip';

    const rawTitleHeader = req.headers['x-title'];
    if (typeof rawTitleHeader === 'string' && rawTitleHeader.trim()) {
      try {
        title = decodeURIComponent(rawTitleHeader);
      } catch {
        title = rawTitleHeader;
      }
    }

    if (contentType.includes('application/json')) {
      const parsed =
        req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)
          ? (req.body as Record<string, unknown>)
          : JSON.parse((await readRawBody(req)).toString('utf8'));

      const base64Input = String(parsed.jpgBase64 || '').replace(/^data:image\/\w+;base64,/, '');
      if (!base64Input) {
        res.statusCode = 400;
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ error: 'Missing JPEG image data.' }));
        return;
      }
      jpgBytes = Buffer.from(base64Input, 'base64');
      if (typeof parsed.filename === 'string') filename = sanitizePdfFilename(parsed.filename);
      if (typeof parsed.title === 'string' && parsed.title.trim()) title = parsed.title;
    } else {
      const rawBuf = await readRawBody(req);
      if (!rawBuf || rawBuf.length < 4) {
        res.statusCode = 400;
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ error: 'Empty JPEG payload received.' }));
        return;
      }
      jpgBytes = rawBuf;
    }

    const pdfBytes = await buildHighResPdfFromJpg(jpgBytes, title);

    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Content-Length', String(pdfBytes.byteLength));
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    res.end(Buffer.from(pdfBytes));
  } catch (err: any) {
    console.error('PDF export error:', err);
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: err?.message || 'Failed to generate high-resolution PDF.' }));
  }
}

export default handleExportPdfRequest;

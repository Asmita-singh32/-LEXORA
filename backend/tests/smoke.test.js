const assert = require('assert');
const http = require('http');
const fs = require('fs/promises');
const os = require('os');
const path = require('path');
const { app } = require('../server');
const { extractPdfPages } = require('../services/pdfService');
const {
  createDocumentChunks,
  splitTextWithOverlap,
} = require('../utils/textChunker');

/**
 * Build a minimal valid 2-page PDF file buffer for testing page-wise extraction.
 */
const buildSampleTwoPagePdf = () => {
  const s1 = 'BT /F1 12 Tf 72 720 Td (Page One Legal Agreement Preamble Clause.) Tj ET';
  const s2 = 'BT /F1 12 Tf 72 720 Td (Page Two Indemnification and Governing Law.) Tj ET';
  const objects = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R 4 0 R] /Count 2 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 5 0 R /Resources << /Font << /F1 7 0 R >> >> >>\nendobj\n',
    '4 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 6 0 R /Resources << /Font << /F1 7 0 R >> >> >>\nendobj\n',
    `5 0 obj\n<< /Length ${Buffer.byteLength(s1, 'utf8')} >>\nstream\n${s1}\nendstream\nendobj\n`,
    `6 0 obj\n<< /Length ${Buffer.byteLength(s2, 'utf8')} >>\nstream\n${s2}\nendstream\nendobj\n`,
    '7 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
  ];

  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, 'utf8'));
    pdf += obj;
  }

  const xrefOffset = Buffer.byteLength(pdf, 'utf8');
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f\r\n`;
  for (let i = 1; i <= objects.length; i += 1) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n\r\n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

  return Buffer.from(pdf, 'utf8');
};

const runTests = async () => {
  console.log('Running LEXORA backend integration & RAG unit tests...');

  // 1. Test real PDF page-by-page extraction
  const tmpPdfPath = path.join(os.tmpdir(), `lexora-test-${Date.now()}.pdf`);
  await fs.writeFile(tmpPdfPath, buildSampleTwoPagePdf());

  try {
    const extracted = await extractPdfPages(tmpPdfPath);
    assert.strictEqual(extracted.numPages, 2, 'Expected 2 PDF pages');
    assert.strictEqual(extracted.pages.length, 2, 'Expected 2 non-empty pages');
    assert.strictEqual(extracted.pages[0].pageNumber, 1);
    assert(
      extracted.pages[0].text.includes('Page One Legal Agreement'),
      'Expected page 1 text'
    );
    assert.strictEqual(extracted.pages[1].pageNumber, 2);
    assert(
      extracted.pages[1].text.includes('Page Two Indemnification'),
      'Expected page 2 text'
    );

    // 2. Test chunking with overlap + metadata preservation
    const longParagraph = Array.from(
      { length: 40 },
      (_, i) =>
        `Clause ${i + 1}: The Licensee shall indemnify the Licensor against third-party claims.`
    ).join(' ');

    const split = splitTextWithOverlap(longParagraph, {
      chunkSize: 500,
      chunkOverlap: 100,
    });
    assert(split.length > 1, 'Expected multiple overlapping chunks');

    const chunks = createDocumentChunks({
      pages: [
        { pageNumber: 1, text: `${extracted.pages[0].text} ${longParagraph}` },
        { pageNumber: 2, text: extracted.pages[1].text },
      ],
      userId: 'user123',
      documentId: 'doc456',
      documentName: 'Master_Services_Agreement',
      chunkSize: 500,
      chunkOverlap: 100,
    });

    assert(chunks.length >= 3, 'Expected chunks across both pages');
    assert.strictEqual(chunks[0].pageNumber, 1);
    assert.strictEqual(chunks[0].chunkIndex, 0);
    assert.strictEqual(chunks[0].userId, 'user123');
    assert.strictEqual(chunks[0].documentId, 'doc456');
    assert.strictEqual(chunks[0].documentName, 'Master_Services_Agreement');
    assert.strictEqual(chunks[chunks.length - 1].pageNumber, 2);

    // 3. Test Express endpoints (health, validation, auth guards, 404)
    const server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const { port } = server.address();
    const baseUrl = `http://127.0.0.1:${port}`;

    try {
      const healthRes = await fetch(`${baseUrl}/api/health`);
      assert.strictEqual(healthRes.status, 200);
      const healthJson = await healthRes.json();
      assert.strictEqual(healthJson.success, true);
      assert.strictEqual(healthJson.service, 'LEXORA Legal Research API');

      const badRegRes = await fetch(`${baseUrl}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'A', email: 'bad', password: '123' }),
      });
      assert.strictEqual(badRegRes.status, 400);
      const badRegJson = await badRegRes.json();
      assert.strictEqual(badRegJson.success, false);

      const docsRes = await fetch(`${baseUrl}/api/documents`);
      assert(
        docsRes.status === 401 || docsRes.status === 503,
        `Expected 401 or 503 on unauthenticated /api/documents, got ${docsRes.status}`
      );

      const chatRes = await fetch(`${baseUrl}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: 'Test' }),
      });
      assert(
        chatRes.status === 401 || chatRes.status === 503,
        `Expected 401 or 503 on unauthenticated /api/chat, got ${chatRes.status}`
      );

      const notFoundRes = await fetch(`${baseUrl}/api/nonexistent`);
      assert.strictEqual(notFoundRes.status, 404);

      console.log('All LEXORA backend integration & RAG unit tests passed!');
    } finally {
      await new Promise((resolve) => server.close(resolve));
    }
  } finally {
    await fs.unlink(tmpPdfPath).catch(() => {});
  }
};

runTests().catch((err) => {
  console.error('Tests failed:', err);
  process.exit(1);
});

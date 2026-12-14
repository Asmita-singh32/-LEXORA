/**
 * Clean extracted PDF page text while preserving readable structure.
 * @param {string} rawText
 * @returns {string}
 */
const cleanPageText = (rawText) => {
  if (!rawText || typeof rawText !== 'string') return '';
  return rawText
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
};

/**
 * Split a single page's text into overlapping chunks, preferring sentence or word boundaries.
 * @param {string} text
 * @param {{ chunkSize?: number, chunkOverlap?: number }} options
 * @returns {string[]}
 */
const splitTextWithOverlap = (
  text,
  { chunkSize = 1100, chunkOverlap = 220 } = {}
) => {
  const cleaned = cleanPageText(text);
  if (!cleaned) return [];
  if (cleaned.length <= chunkSize) return [cleaned];

  const chunks = [];
  let start = 0;
  const safeOverlap = Math.min(chunkOverlap, Math.floor(chunkSize / 2));

  while (start < cleaned.length) {
    let end = Math.min(start + chunkSize, cleaned.length);

    if (end < cleaned.length) {
      // Try to snap back to a sentence end or whitespace boundary within the last 25% of the chunk
      const minBoundary = start + Math.floor(chunkSize * 0.72);
      const slice = cleaned.slice(start, end);
      const sentenceEnd = Math.max(
        slice.lastIndexOf('. '),
        slice.lastIndexOf('.\n'),
        slice.lastIndexOf('; '),
        slice.lastIndexOf('\n\n')
      );
      if (sentenceEnd !== -1 && start + sentenceEnd + 1 >= minBoundary) {
        end = start + sentenceEnd + 1;
      } else {
        const lastSpace = slice.lastIndexOf(' ');
        if (lastSpace !== -1 && start + lastSpace >= minBoundary) {
          end = start + lastSpace;
        }
      }
    }

    const chunkText = cleaned.slice(start, end).trim();
    if (chunkText.length > 0) {
      chunks.push(chunkText);
    }

    if (end >= cleaned.length) break;

    const nextStart = end - safeOverlap;
    start = nextStart > start ? nextStart : end;
  }

  return chunks;
};

/**
 * Build structured chunk records from page-wise extracted text.
 * Preserves userId, documentId, documentName, pageNumber, chunkIndex, and text.
 */
const createDocumentChunks = ({
  pages,
  userId,
  documentId,
  documentName,
  chunkSize = 1100,
  chunkOverlap = 220,
}) => {
  const records = [];
  let chunkIndex = 0;

  for (const page of pages) {
    const pageChunks = splitTextWithOverlap(page.text, {
      chunkSize,
      chunkOverlap,
    });

    for (const chunkText of pageChunks) {
      records.push({
        userId,
        documentId,
        documentName,
        pageNumber: page.pageNumber,
        chunkIndex,
        text: chunkText,
      });
      chunkIndex += 1;
    }
  }

  return records;
};

module.exports = {
  cleanPageText,
  splitTextWithOverlap,
  createDocumentChunks,
};

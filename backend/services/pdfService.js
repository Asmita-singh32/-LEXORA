const fs = require('fs/promises');
const pdfParse = require('pdf-parse');
const { cleanPageText } = require('../utils/textChunker');

/**
 * Extract text page-by-page from a PDF file on disk.
 * Preserves exact 1-based page numbers for grounded legal citations.
 * @param {string} filePath
 * @returns {Promise<{ numPages: number, pages: Array<{ pageNumber: number, text: string }>, info: object | null }>}
 */
const extractPdfPages = async (filePath) => {
  const fileBuffer = await fs.readFile(filePath);
  // Ensure a standalone zero-offset Uint8Array (Node Buffer pool slices can have non-zero byteOffset)
  const dataBuffer = Uint8Array.from(fileBuffer);
  const pages = [];

  const options = {
    pagerender: async (pageData) => {
      const textContent = await pageData.getTextContent({
        normalizeWhitespace: false,
        disableCombineTextItems: false,
      });

      let lastY;
      let pageText = '';
      for (const item of textContent.items) {
        const currentY = item.transform ? item.transform[5] : undefined;
        if (lastY === currentY || lastY === undefined) {
          pageText += item.str;
        } else {
          pageText += `\n${item.str}`;
        }
        lastY = currentY;
      }

      const pageNumber = pageData.pageNumber || pages.length + 1;
      const cleaned = cleanPageText(pageText);
      pages.push({
        pageNumber,
        text: cleaned,
      });

      return cleaned;
    },
  };

  const parsed = await pdfParse(dataBuffer, options);
  pages.sort((a, b) => a.pageNumber - b.pageNumber);

  const nonEmptyPages = pages.filter((p) => p.text.length > 0);
  if (nonEmptyPages.length === 0) {
    throw new Error(
      'No extractable text found in this PDF. Scanned image-only PDFs require OCR before upload.'
    );
  }

  return {
    numPages: parsed.numpages || pages.length,
    pages: nonEmptyPages,
    info: parsed.info || null,
  };
};

module.exports = { extractPdfPages };

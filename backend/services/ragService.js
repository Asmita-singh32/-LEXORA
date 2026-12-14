const path = require('path');
const Document = require('../models/Document');
const DocumentChunk = require('../models/DocumentChunk');
const { extractPdfPages } = require('./pdfService');
const { createDocumentChunks } = require('../utils/textChunker');
const {
  generateEmbeddings,
  embedQuery,
  generateGroundedLegalAnswer,
} = require('./geminiService');
const { searchRelevantChunks } = require('./vectorSearchService');

/**
 * Full document ingestion pipeline:
 * PDF Upload -> Page-wise Text Extraction -> Chunking with Overlap -> Gemini Embeddings -> MongoDB Storage
 */
const ingestPdfDocument = async ({ userId, file, title, category }) => {
  const cleanTitle =
    (title && title.trim()) ||
    path.basename(file.originalname, path.extname(file.originalname));

  const doc = await Document.create({
    userId,
    title: cleanTitle,
    originalName: file.originalname,
    storedFilename: file.filename,
    filePath: file.path,
    fileSize: file.size,
    mimeType: file.mimetype || 'application/pdf',
    category: (category && category.trim()) || 'Legal Brief',
    status: 'processing',
  });

  try {
    // Step 1: Extract page-by-page text
    const { numPages, pages } = await extractPdfPages(file.path);

    // Step 2: Create overlapping chunks preserving page numbers & metadata
    const chunkRecords = createDocumentChunks({
      pages,
      userId,
      documentId: doc._id,
      documentName: cleanTitle,
      chunkSize: 1100,
      chunkOverlap: 220,
    });

    if (chunkRecords.length === 0) {
      throw new Error('Could not create text chunks from extracted PDF pages.');
    }

    // Step 3: Generate Gemini embeddings (gemini-embedding-001)
    const textsToEmbed = chunkRecords.map((c) => c.text);
    const embeddings = await generateEmbeddings(
      textsToEmbed,
      'RETRIEVAL_DOCUMENT'
    );

    // Step 4: Persist chunks + vectors in MongoDB
    const chunksWithVectors = chunkRecords.map((chunk, idx) => ({
      ...chunk,
      embedding: embeddings[idx],
    }));

    await DocumentChunk.insertMany(chunksWithVectors);

    // Step 5: Update document metadata
    doc.pageCount = numPages;
    doc.chunkCount = chunksWithVectors.length;
    doc.pagePreviews = pages.slice(0, 10).map((p) => ({
      pageNumber: p.pageNumber,
      snippet: p.text.slice(0, 240),
    }));
    doc.status = 'ready';
    doc.errorMessage = '';
    await doc.save();

    return doc;
  } catch (error) {
    await DocumentChunk.deleteMany({ documentId: doc._id }).catch(() => {});
    doc.status = 'failed';
    doc.errorMessage = error.message || 'Document ingestion failed.';
    await doc.save().catch(() => {});
    throw error;
  }
};

/**
 * Full RAG query pipeline:
 * Question -> Query Embedding -> Vector Search -> Grounded Context -> Gemini LLM -> Answer + Citations
 */
const runRagQuery = async ({
  userId,
  question,
  documentIds = [],
  chatHistory = [],
}) => {
  const queryEmbedding = await embedQuery(question);

  const { chunks, searchMode } = await searchRelevantChunks({
    userId,
    queryEmbedding,
    documentIds,
    limit: 6,
    minScore: 0.42,
  });

  const { answer, insufficientContext } = await generateGroundedLegalAnswer({
    question,
    retrievedChunks: chunks,
    chatHistory,
  });

  const sources = chunks.map((chunk) => ({
    documentId: chunk.documentId,
    documentName: chunk.documentName,
    pageNumber: chunk.pageNumber,
    chunkIndex: chunk.chunkIndex,
    score: Number((chunk.score || 0).toFixed(4)),
    snippet:
      chunk.text.length > 320
        ? `${chunk.text.slice(0, 320).trim()}...`
        : chunk.text,
  }));

  return {
    answer,
    sources,
    insufficientContext,
    searchMode,
  };
};

module.exports = {
  ingestPdfDocument,
  runRagQuery,
};

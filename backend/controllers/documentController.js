const fs = require('fs/promises');
const Document = require('../models/Document');
const DocumentChunk = require('../models/DocumentChunk');
const { ingestPdfDocument } = require('../services/ragService');
const { summarizeLegalDocument } = require('../services/geminiService');

// POST /api/documents/upload
const uploadDocuments = async (req, res, next) => {
  try {
    const files = Array.isArray(req.files)
      ? req.files
      : req.files
      ? [...(req.files.file || []), ...(req.files.files || [])]
      : req.file
      ? [req.file]
      : [];

    if (files.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Please attach at least one PDF file to upload.',
      });
    }

    const { title, category } = req.body;
    const results = [];
    const errors = [];

    for (let i = 0; i < files.length; i += 1) {
      const file = files[i];
      try {
        const doc = await ingestPdfDocument({
          userId: req.user._id,
          file,
          title: files.length === 1 ? title : undefined,
          category,
        });
        results.push(doc);
      } catch (err) {
        errors.push({
          fileName: file.originalname,
          message: err.message || 'Failed to process PDF.',
        });
      }
    }

    if (results.length === 0) {
      return res.status(422).json({
        success: false,
        message: errors[0]?.message || 'Failed to process uploaded PDF(s).',
        errors,
      });
    }

    res.status(201).json({
      success: true,
      message:
        results.length === 1
          ? `"${results[0].title}" processed and indexed (${results[0].chunkCount} chunks).`
          : `${results.length} documents processed and indexed.`,
      document: results[0],
      documents: results,
      errors,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/documents
const getDocuments = async (req, res, next) => {
  try {
    const { search, status, category } = req.query;
    const filter = { userId: req.user._id };

    if (status && ['processing', 'ready', 'failed'].includes(status)) {
      filter.status = status;
    }
    if (category && category !== 'All') {
      filter.category = category;
    }
    if (search && search.trim()) {
      const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ title: regex }, { originalName: regex }, { category: regex }];
    }

    const documents = await Document.find(filter)
      .sort({ createdAt: -1 })
      .select('-filePath');

    res.json({
      success: true,
      count: documents.length,
      documents,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/documents/:id
const getDocumentById = async (req, res, next) => {
  try {
    const document = await Document.findOne({
      _id: req.params.id,
      userId: req.user._id,
    }).select('-filePath');

    if (!document) {
      return res.status(404).json({
        success: false,
        message: 'Document not found.',
      });
    }

    res.json({
      success: true,
      document,
    });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/documents/:id
const deleteDocument = async (req, res, next) => {
  try {
    const document = await Document.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!document) {
      return res.status(404).json({
        success: false,
        message: 'Document not found.',
      });
    }

    await DocumentChunk.deleteMany({
      documentId: document._id,
      userId: req.user._id,
    });

    if (document.filePath) {
      await fs.unlink(document.filePath).catch((err) => {
        if (err.code !== 'ENOENT') {
          console.warn(`[Upload] Could not remove file ${document.filePath}: ${err.message}`);
        }
      });
    }

    await Document.deleteOne({ _id: document._id, userId: req.user._id });

    res.json({
      success: true,
      message: `"${document.title}" and its indexed vectors were deleted.`,
      deletedId: document._id,
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/documents/:id/summarize
const summarizeDocument = async (req, res, next) => {
  try {
    const { regenerate } = req.body || {};
    const document = await Document.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!document) {
      return res.status(404).json({
        success: false,
        message: 'Document not found.',
      });
    }

    if (document.status !== 'ready') {
      return res.status(400).json({
        success: false,
        message: 'Document is not ready for summarization.',
      });
    }

    if (document.summary && !regenerate) {
      return res.json({
        success: true,
        summary: document.summary,
        summaryUpdatedAt: document.summaryUpdatedAt,
        cached: true,
        document,
      });
    }

    // Reconstruct page text from stored chunks in page/chunk order
    const chunks = await DocumentChunk.find({
      documentId: document._id,
      userId: req.user._id,
    })
      .sort({ pageNumber: 1, chunkIndex: 1 })
      .select('pageNumber text')
      .lean();

    if (!chunks || chunks.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No indexed text found for this document.',
      });
    }

    const pageMap = new Map();
    for (const chunk of chunks) {
      const prev = pageMap.get(chunk.pageNumber) || '';
      pageMap.set(
        chunk.pageNumber,
        prev ? `${prev}\n${chunk.text}` : chunk.text
      );
    }

    const pages = Array.from(pageMap.entries())
      .sort((a, b) => a[0] - b[0])
      .map(([pageNumber, text]) => ({ pageNumber, text }));

    const summary = await summarizeLegalDocument({
      documentTitle: document.title,
      pages,
    });

    document.summary = summary;
    document.summaryUpdatedAt = new Date();
    await document.save();

    res.json({
      success: true,
      summary: document.summary,
      summaryUpdatedAt: document.summaryUpdatedAt,
      cached: false,
      document,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  uploadDocuments,
  getDocuments,
  getDocumentById,
  deleteDocument,
  summarizeDocument,
};

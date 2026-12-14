const mongoose = require('mongoose');
const DocumentChunk = require('../models/DocumentChunk');
const { env } = require('../config/env');

const cosineSimilarity = (vecA, vecB) => {
  if (!vecA || !vecB || vecA.length !== vecB.length) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < vecA.length; i += 1) {
    dot += vecA[i] * vecB[i];
    normA += vecA[i] * vecA[i];
    normB += vecB[i] * vecB[i];
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom === 0 ? 0 : dot / denom;
};

/**
 * Retrieve the most semantically relevant chunks for a user's query using MongoDB Atlas Vector Search.
 * Scopes strictly to the authenticated user's documents (and optional selected documentIds).
 */
const searchRelevantChunks = async ({
  userId,
  queryEmbedding,
  documentIds = [],
  limit = 6,
  minScore = 0.42,
}) => {
  const userObjectId = new mongoose.Types.ObjectId(userId);
  const validDocIds = (documentIds || [])
    .filter((id) => mongoose.Types.ObjectId.isValid(id))
    .map((id) => new mongoose.Types.ObjectId(id));

  const vectorFilter =
    validDocIds.length > 0
      ? {
          userId: userObjectId,
          documentId: { $in: validDocIds },
        }
      : {
          userId: userObjectId,
        };

  try {
    const pipeline = [
      {
        $vectorSearch: {
          index: env.MONGODB_VECTOR_INDEX,
          path: 'embedding',
          queryVector: queryEmbedding,
          numCandidates: Math.max(limit * 15, 100),
          limit,
          filter: vectorFilter,
        },
      },
      {
        $project: {
          userId: 1,
          documentId: 1,
          documentName: 1,
          pageNumber: 1,
          chunkIndex: 1,
          text: 1,
          score: { $meta: 'vectorSearchScore' },
        },
      },
    ];

    const results = await DocumentChunk.aggregate(pipeline);

    const filtered = results.filter((r) => (r.score || 0) >= minScore);
    return {
      chunks: filtered,
      searchMode: 'atlas_vector_search',
    };
  } catch (error) {
    const isIndexOrStageMissing =
      error.code === 40324 ||
      error.code === 31082 ||
      /\$vectorSearch|vector index|SearchNotEnabled|PlanExecutor/i.test(
        error.message || ''
      );

    if (!isIndexOrStageMissing) {
      throw error;
    }

    console.warn(
      `[VectorSearch] Atlas $vectorSearch unavailable (${error.message}). Using scoped cosine similarity fallback. Create Atlas Vector Search index "${env.MONGODB_VECTOR_INDEX}" for production scale.`
    );

    const query = { userId: userObjectId };
    if (validDocIds.length > 0) {
      query.documentId = { $in: validDocIds };
    }

    const candidateChunks = await DocumentChunk.find(query)
      .select('userId documentId documentName pageNumber chunkIndex text embedding')
      .lean();

    const scored = candidateChunks
      .map((chunk) => ({
        _id: chunk._id,
        userId: chunk.userId,
        documentId: chunk.documentId,
        documentName: chunk.documentName,
        pageNumber: chunk.pageNumber,
        chunkIndex: chunk.chunkIndex,
        text: chunk.text,
        score: cosineSimilarity(queryEmbedding, chunk.embedding),
      }))
      .sort((a, b) => b.score - a.score)
      .slice(0, limit)
      .filter((r) => r.score >= minScore);

    return {
      chunks: scored,
      searchMode: 'cosine_fallback',
    };
  }
};

module.exports = { searchRelevantChunks };

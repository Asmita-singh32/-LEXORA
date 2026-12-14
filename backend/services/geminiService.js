const { GoogleGenAI } = require('@google/genai');
const { env, getConfigStatus } = require('../config/env');

const EMBEDDING_DIMENSIONS = 768;

let cachedClient = null;
let cachedApiKey = null;

const getGeminiClient = () => {
  const { geminiConfigured } = getConfigStatus();
  if (!geminiConfigured) {
    const err = new Error(
      'GEMINI_API_KEY is not configured in backend/.env. Please add your Google Gemini API key.'
    );
    err.statusCode = 503;
    throw err;
  }

  if (!cachedClient || cachedApiKey !== env.GEMINI_API_KEY) {
    cachedClient = new GoogleGenAI({ apiKey: env.GEMINI_API_KEY });
    cachedApiKey = env.GEMINI_API_KEY;
  }
  return cachedClient;
};

/**
 * Generate embeddings for an array of text strings using gemini-embedding-001.
 * @param {string[]} texts
 * @param {'RETRIEVAL_DOCUMENT' | 'RETRIEVAL_QUERY'} taskType
 * @returns {Promise<number[][]>}
 */
const generateEmbeddings = async (texts, taskType = 'RETRIEVAL_DOCUMENT') => {
  if (!Array.isArray(texts) || texts.length === 0) return [];

  const ai = getGeminiClient();
  const batchSize = 20;
  const allEmbeddings = [];

  for (let i = 0; i < texts.length; i += batchSize) {
    const batch = texts.slice(i, i + batchSize);
    const response = await ai.models.embedContent({
      model: env.GEMINI_EMBEDDING_MODEL,
      contents: batch,
      config: {
        taskType,
        outputDimensionality: EMBEDDING_DIMENSIONS,
      },
    });

    if (!response.embeddings || response.embeddings.length !== batch.length) {
      throw new Error('Unexpected embedding response from Gemini API.');
    }

    for (const item of response.embeddings) {
      if (!Array.isArray(item.values) || item.values.length === 0) {
        throw new Error('Gemini returned an empty embedding vector.');
      }
      allEmbeddings.push(item.values);
    }
  }

  return allEmbeddings;
};

/**
 * Generate a single query embedding optimized for retrieval.
 * @param {string} queryText
 * @returns {Promise<number[]>}
 */
const embedQuery = async (queryText) => {
  const [embedding] = await generateEmbeddings([queryText], 'RETRIEVAL_QUERY');
  return embedding;
};

/**
 * Generate a grounded legal research answer from retrieved document chunks.
 * Strictly prohibits fabricating citations or page numbers.
 */
const generateGroundedLegalAnswer = async ({
  question,
  retrievedChunks,
  chatHistory = [],
}) => {
  const ai = getGeminiClient();

  if (!retrievedChunks || retrievedChunks.length === 0) {
    return {
      answer:
        'The uploaded documents do not contain sufficient information to answer this question. Please upload relevant legal documents or broaden your document filter and try again.',
      insufficientContext: true,
    };
  }

  const contextBlock = retrievedChunks
    .map(
      (chunk, idx) =>
        `[SOURCE ${idx + 1}]\nDocument: ${chunk.documentName}\nPage: ${chunk.pageNumber}\nChunk: ${chunk.chunkIndex}\nRelevance Score: ${(chunk.score || 0).toFixed(3)}\nExcerpt:\n"""\n${chunk.text}\n"""`
    )
    .join('\n\n');

  const systemInstruction = `You are LEXORA, an expert AI Legal Research Assistant.

STRICT GROUNDING RULES:
1. Answer ONLY using facts, clauses, holdings, and statements explicitly present in the provided [SOURCE] excerpts.
2. NEVER fabricate citations, case names, statutes, clause numbers, or page numbers.
3. Every factual claim or legal point must cite the exact document name and page number from the source metadata using the format: [Document Name, p. X].
4. If the provided sources do NOT contain sufficient information to answer the user's question (or only partially address it), you MUST explicitly state: "The uploaded documents do not contain sufficient information to fully answer this question." and clearly distinguish what IS in the documents versus what is missing.
5. Maintain an authoritative, objective, structured legal-memo tone using clean Markdown (headings, bullet points, and clear clause references).
6. Do not mention internal chunk IDs or relevance scores in your prose; cite only document names and page numbers.`;

  const recentHistory = chatHistory.slice(-6).map((msg) => ({
    role: msg.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: msg.content }],
  }));

  const currentPrompt = `Retrieved Legal Context:\n\n${contextBlock}\n\n---\n\nUser Legal Research Question:\n${question}\n\nProvide a thorough, grounded legal answer citing exact [Document Name, p. X] references from the context above.`;

  const contents = [
    ...recentHistory,
    { role: 'user', parts: [{ text: currentPrompt }] },
  ];

  const response = await ai.models.generateContent({
    model: env.GEMINI_CHAT_MODEL,
    contents,
    config: {
      systemInstruction,
      temperature: 0.2,
    },
  });

  const answerText = (response.text || '').trim();
  const insufficientPhrase =
    /do not contain sufficient information|does not contain sufficient information|insufficient information in the uploaded documents/i.test(
      answerText
    );

  return {
    answer:
      answerText ||
      'The uploaded documents do not contain sufficient information to answer this question.',
    insufficientContext: insufficientPhrase,
  };
};

/**
 * Summarize a legal document using its extracted page-wise text.
 * Handles long documents cleanly by condensing sections if needed.
 */
const summarizeLegalDocument = async ({ documentTitle, pages }) => {
  const ai = getGeminiClient();

  const formattedPages = pages
    .map((p) => `[Page ${p.pageNumber}]\n${p.text}`)
    .join('\n\n');

  const MAX_DIRECT_CHARS = 48000;
  let sourceMaterial = formattedPages;

  if (formattedPages.length > MAX_DIRECT_CHARS) {
    // Map step: summarize large segments with page markers preserved
    const segmentSize = 36000;
    const segmentSummaries = [];

    for (let i = 0; i < formattedPages.length; i += segmentSize) {
      const segment = formattedPages.slice(i, i + segmentSize);
      const mapResponse = await ai.models.generateContent({
        model: env.GEMINI_CHAT_MODEL,
        contents: `Extract all key legal facts, parties, clauses, obligations, dates, holdings, and page references ([Page X]) from this excerpt of "${documentTitle}":\n\n${segment}`,
        config: { temperature: 0.1 },
      });
      if (mapResponse.text) {
        segmentSummaries.push(mapResponse.text.trim());
      }
    }

    sourceMaterial = segmentSummaries.join('\n\n---\n\n');
  }

  const summaryPrompt = `You are LEXORA, an expert Legal Research Assistant. Produce a structured, executive legal summary of the document "${documentTitle}" strictly grounded in the text below. Cite page numbers as [p. X] wherever referencing specific clauses or facts.

Use the following Markdown structure:
### 1. Document Overview & Classification
Identify document type, parties, effective date/jurisdiction (if stated), and overall purpose.

### 2. Key Legal Issues & Core Provisions
Summarize the primary legal provisions, arguments, claims, or contractual terms with [p. X] citations.

### 3. Rights, Obligations & Liabilities
Highlight material duties, representations, indemnities, remedies, or court holdings.

### 4. Critical Dates, Thresholds & Risk Flags
List deadlines, monetary figures, termination conditions, or potential ambiguities/risks found in the text.

Document Text:
${sourceMaterial}`;

  const response = await ai.models.generateContent({
    model: env.GEMINI_CHAT_MODEL,
    contents: summaryPrompt,
    config: {
      temperature: 0.2,
    },
  });

  return (response.text || '').trim();
};

module.exports = {
  EMBEDDING_DIMENSIONS,
  generateEmbeddings,
  embedQuery,
  generateGroundedLegalAnswer,
  summarizeLegalDocument,
};

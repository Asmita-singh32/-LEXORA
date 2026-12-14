import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  Upload,
  FileText,
  Search,
  Trash2,
  Sparkles,
  MessageSquareText,
  Loader2,
  CheckCircle2,
  AlertCircle,
  X,
  RefreshCw,
} from 'lucide-react';
import { documentAPI } from '../services/api';

const CATEGORIES = [
  'All',
  'Legal Brief',
  'Contract / Agreement',
  'Statute / Regulation',
  'Court Opinion',
  'Due Diligence',
  'Other',
];

const formatBytes = (bytes = 0) => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

export default function DocumentsPage() {
  const navigate = useNavigate();

  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');

  // Upload state
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [uploadCategory, setUploadCategory] = useState('Legal Brief');
  const [customTitle, setCustomTitle] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [dragActive, setDragActive] = useState(false);

  // Feedback
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Summary modal state
  const [summaryDoc, setSummaryDoc] = useState(null);
  const [summarizing, setSummarizing] = useState(false);

  const fetchDocuments = useCallback(async () => {
    setLoading(true);
    try {
      const res = await documentAPI.list({
        search: search.trim() || undefined,
        category: categoryFilter !== 'All' ? categoryFilter : undefined,
      });
      setDocuments(res.documents || []);
    } catch (err) {
      setError(err.message || 'Failed to load documents.');
    } finally {
      setLoading(false);
    }
  }, [search, categoryFilter]);

  useEffect(() => {
    const timer = setTimeout(fetchDocuments, 200);
    return () => clearTimeout(timer);
  }, [fetchDocuments]);

  const handleFilePick = (fileList) => {
    const pdfs = Array.from(fileList || []).filter(
      (f) => f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf')
    );
    if (pdfs.length === 0) {
      setError('Only PDF files (.pdf) are supported.');
      return;
    }
    setError('');
    setSelectedFiles(pdfs.slice(0, 5));
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (selectedFiles.length === 0 || uploading) return;

    setError('');
    setSuccessMsg('');
    setUploading(true);
    setUploadProgress(0);

    try {
      const formData = new FormData();
      selectedFiles.forEach((file) => formData.append('files', file));
      formData.append('category', uploadCategory);
      if (selectedFiles.length === 1 && customTitle.trim()) {
        formData.append('title', customTitle.trim());
      }

      const res = await documentAPI.upload(formData, (evt) => {
        if (evt.total) {
          setUploadProgress(Math.round((evt.loaded * 100) / evt.total));
        }
      });

      setSuccessMsg(res.message || 'PDF(s) indexed successfully.');
      setSelectedFiles([]);
      setCustomTitle('');
      await fetchDocuments();
    } catch (err) {
      setError(err.message || 'Upload and indexing failed.');
    } finally {
      setUploading(false);
      setUploadProgress(0);
    }
  };

  const handleDelete = async (doc) => {
    if (
      !window.confirm(
        `Delete "${doc.title}" and all its indexed vector chunks? This cannot be undone.`
      )
    ) {
      return;
    }

    setError('');
    setSuccessMsg('');
    try {
      const res = await documentAPI.remove(doc._id);
      setSuccessMsg(res.message || 'Document deleted.');
      setDocuments((prev) => prev.filter((d) => d._id !== doc._id));
      if (summaryDoc?._id === doc._id) setSummaryDoc(null);
    } catch (err) {
      setError(err.message || 'Failed to delete document.');
    }
  };

  const handleSummarize = async (doc, regenerate = false) => {
    setSummaryDoc(doc);
    if (doc.summary && !regenerate) return;

    setSummarizing(true);
    setError('');
    try {
      const res = await documentAPI.summarize(doc._id, regenerate);
      const updated = res.document;
      setSummaryDoc(updated);
      setDocuments((prev) =>
        prev.map((d) => (d._id === updated._id ? updated : d))
      );
    } catch (err) {
      setError(err.message || 'Failed to generate document summary.');
    } finally {
      setSummarizing(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-6 py-8 space-y-8">
      <div>
        <p className="text-xs font-semibold uppercase tracking-widest text-[#C6A15B]">
          Knowledge Base
        </p>
        <h1 className="mt-1 text-2xl sm:text-3xl font-bold text-[#101B33]">
          Document Library
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Upload legal PDFs for page-by-page extraction, chunking, and Gemini vector
          indexing.
        </p>
      </div>

      {/* Status Messages */}
      {error && (
        <div className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}
      {successMsg && (
        <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
          <CheckCircle2 className="h-5 w-5 shrink-0 mt-0.5" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Upload Card */}
      <form
        onSubmit={handleUpload}
        className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card space-y-5"
      >
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragActive(true);
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragActive(false);
            handleFilePick(e.dataTransfer.files);
          }}
          className={`rounded-xl border-2 border-dashed p-8 text-center transition-colors ${
            dragActive
              ? 'border-[#C6A15B] bg-[#F8F3E8]/50'
              : 'border-slate-300 bg-[#F5F7FA]/60 hover:border-[#243B64]/50'
          }`}
        >
          <Upload className="mx-auto h-9 w-9 text-[#243B64]" />
          <p className="mt-3 text-sm font-semibold text-[#101B33]">
            Drag and drop up to 5 legal PDFs here
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Supports text-selectable PDF files up to 20 MB each
          </p>
          <label className="mt-4 inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#243B64] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D3154] transition-colors">
            <span>Browse PDF Files</span>
            <input
              type="file"
              accept=".pdf,application/pdf"
              multiple
              onChange={(e) => handleFilePick(e.target.files)}
              className="hidden"
            />
          </label>

          {selectedFiles.length > 0 && (
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              {selectedFiles.map((f) => (
                <span
                  key={f.name}
                  className="inline-flex items-center gap-1.5 rounded-full bg-white border border-slate-200 px-3 py-1 text-xs font-medium text-[#101B33]"
                >
                  <FileText className="h-3.5 w-3.5 text-[#C6A15B]" />
                  {f.name} ({formatBytes(f.size)})
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-3 items-end">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-[#243B64]">
              Document Category
            </label>
            <select
              value={uploadCategory}
              onChange={(e) => setUploadCategory(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#101B33] focus:border-[#243B64] focus:outline-none"
            >
              {CATEGORIES.filter((c) => c !== 'All').map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-[#243B64]">
              Custom Title (optional, single PDF)
            </label>
            <input
              type="text"
              disabled={selectedFiles.length > 1}
              value={customTitle}
              onChange={(e) => setCustomTitle(e.target.value)}
              placeholder="e.g., Enterprise MSA 2026"
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-[#101B33] disabled:bg-slate-100 focus:border-[#243B64] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={selectedFiles.length === 0 || uploading}
            className="flex h-10 items-center justify-center gap-2 rounded-lg bg-[#C6A15B] px-5 text-sm font-semibold text-[#101B33] shadow-sm hover:bg-[#D9BA7C] disabled:opacity-50 transition-colors"
          >
            {uploading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                {uploadProgress < 100
                  ? `Uploading ${uploadProgress}%`
                  : 'Indexing Vectors...'}
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                Upload &amp; Index PDF
              </>
            )}
          </button>
        </div>
      </form>

      {/* Search & Filter */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search documents by title or filename..."
            className="w-full rounded-lg border border-slate-300 bg-white pl-10 pr-4 py-2 text-sm text-[#101B33] focus:border-[#243B64] focus:outline-none"
          />
        </div>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-[#101B33] focus:border-[#243B64] focus:outline-none"
        >
          {CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {cat === 'All' ? 'All Categories' : cat}
            </option>
          ))}
        </select>
      </div>

      {/* Document List */}
      {loading ? (
        <div className="flex justify-center py-16 text-slate-400">
          <Loader2 className="h-7 w-7 animate-spin" />
        </div>
      ) : documents.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center shadow-card">
          <FileText className="mx-auto h-10 w-10 text-slate-300" />
          <h3 className="mt-3 text-base font-semibold text-[#101B33]">
            No legal documents found
          </h3>
          <p className="mt-1 text-sm text-slate-500">
            Upload a PDF above to begin semantic legal research.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {documents.map((doc) => (
            <div
              key={doc._id}
              className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-card hover:border-[#243B64]/40 transition-colors"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#243B64]/10 text-[#243B64]">
                      <FileText className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-semibold text-[#101B33]">
                        {doc.title}
                      </h3>
                      <p className="truncate text-xs text-slate-400">
                        {doc.originalName}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                      doc.status === 'ready'
                        ? 'bg-emerald-50 text-emerald-700'
                        : doc.status === 'failed'
                        ? 'bg-red-50 text-red-700'
                        : 'bg-amber-50 text-amber-700'
                    }`}
                  >
                    {doc.status}
                  </span>
                </div>

                <div className="mt-4 grid grid-cols-3 gap-2 rounded-lg bg-[#F5F7FA] p-2.5 text-center text-xs">
                  <div>
                    <p className="font-semibold text-[#101B33]">{doc.pageCount}</p>
                    <p className="text-[11px] text-slate-500">Pages</p>
                  </div>
                  <div>
                    <p className="font-semibold text-[#101B33]">{doc.chunkCount}</p>
                    <p className="text-[11px] text-slate-500">Chunks</p>
                  </div>
                  <div>
                    <p className="font-semibold text-[#101B33]">
                      {formatBytes(doc.fileSize)}
                    </p>
                    <p className="text-[11px] text-slate-500">Size</p>
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between text-[11px] text-slate-500">
                  <span className="rounded bg-[#F8F3E8] px-2 py-0.5 font-medium text-[#243B64]">
                    {doc.category}
                  </span>
                  <span>{new Date(doc.createdAt).toLocaleDateString()}</span>
                </div>

                {doc.errorMessage && (
                  <p className="mt-2 text-xs text-red-600">{doc.errorMessage}</p>
                )}
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center gap-2">
                <button
                  type="button"
                  disabled={doc.status !== 'ready'}
                  onClick={() => navigate(`/chat?doc=${doc._id}`)}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#243B64] px-3 py-2 text-xs font-semibold text-white hover:bg-[#1D3154] disabled:opacity-40 transition-colors"
                >
                  <MessageSquareText className="h-3.5 w-3.5" />
                  Ask AI
                </button>
                <button
                  type="button"
                  disabled={doc.status !== 'ready'}
                  onClick={() => handleSummarize(doc, false)}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-[#101B33] hover:bg-slate-50 disabled:opacity-40 transition-colors"
                >
                  <Sparkles className="h-3.5 w-3.5 text-[#C6A15B]" />
                  {doc.summary ? 'View Summary' : 'Summarize'}
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(doc)}
                  title="Delete document"
                  className="rounded-lg border border-slate-200 p-2 text-slate-400 hover:border-red-200 hover:bg-red-50 hover:text-red-600 transition-colors"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Summary Modal */}
      {summaryDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#101B33]/60 p-4 backdrop-blur-sm">
          <div className="flex max-h-[88vh] w-full max-w-3xl flex-col rounded-2xl bg-white shadow-elevated overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-200 bg-[#101B33] px-6 py-4 text-white">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#C6A15B]">
                  Executive Legal Summary
                </p>
                <h2 className="truncate text-base font-bold">{summaryDoc.title}</h2>
              </div>
              <button
                type="button"
                onClick={() => setSummaryDoc(null)}
                className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-5">
              {summarizing ? (
                <div className="flex flex-col items-center justify-center py-16 text-[#243B64]">
                  <Loader2 className="h-8 w-8 animate-spin text-[#C6A15B]" />
                  <p className="mt-3 text-sm font-medium">
                    Analyzing clauses and generating structured summary...
                  </p>
                </div>
              ) : summaryDoc.summary ? (
                <div className="legal-prose text-sm text-slate-800">
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>
                    {summaryDoc.summary}
                  </ReactMarkdown>
                </div>
              ) : (
                <p className="text-sm text-slate-500">No summary available yet.</p>
              )}
            </div>

            <div className="flex items-center justify-between border-t border-slate-200 bg-[#F5F7FA] px-6 py-3.5">
              <span className="text-xs text-slate-500">
                {summaryDoc.summaryUpdatedAt
                  ? `Generated ${new Date(
                      summaryDoc.summaryUpdatedAt
                    ).toLocaleString()}`
                  : `${summaryDoc.pageCount} pages`}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={summarizing}
                  onClick={() => handleSummarize(summaryDoc, true)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-[#101B33] hover:bg-slate-50 disabled:opacity-50"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Regenerate
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const id = summaryDoc._id;
                    setSummaryDoc(null);
                    navigate(`/chat?doc=${id}`);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#243B64] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1D3154]"
                >
                  <MessageSquareText className="h-3.5 w-3.5" />
                  Research This Document
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

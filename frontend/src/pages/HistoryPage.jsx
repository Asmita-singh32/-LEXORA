import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  History,
  MessageSquareText,
  Search,
  Trash2,
  Clock,
  ArrowRight,
  Loader2,
  AlertCircle,
  FileText,
} from 'lucide-react';
import { chatAPI } from '../services/api';

export default function HistoryPage() {
  const [chats, setChats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const loadHistory = async () => {
      try {
        const res = await chatAPI.history();
        if (active) setChats(res.chats || []);
      } catch (err) {
        if (active) setError(err.message || 'Failed to load chat history.');
      } finally {
        if (active) setLoading(false);
      }
    };
    loadHistory();
    return () => {
      active = false;
    };
  }, []);

  const handleDelete = async (id, title) => {
    if (!window.confirm(`Delete conversation "${title}"?`)) return;
    try {
      await chatAPI.remove(id);
      setChats((prev) => prev.filter((c) => c._id !== id));
    } catch (err) {
      setError(err.message || 'Failed to delete conversation.');
    }
  };

  const filtered = chats.filter((c) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      (c.title || '').toLowerCase().includes(q) ||
      (c.lastMessagePreview || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="mx-auto max-w-6xl px-6 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#C6A15B]">
            Audit Trail
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold text-[#101B33]">
            Chat History
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Revisit saved legal research threads and their retrieved document citations.
          </p>
        </div>

        <Link
          to="/chat"
          className="inline-flex items-center gap-2 rounded-lg bg-[#243B64] px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#1D3154] transition-colors"
        >
          <MessageSquareText className="h-4 w-4 text-[#C6A15B]" />
          New Research Chat
        </Link>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <AlertCircle className="h-5 w-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="relative max-w-md">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Filter conversations by topic..."
          className="w-full rounded-lg border border-slate-300 bg-white pl-10 pr-4 py-2 text-sm text-[#101B33] focus:border-[#243B64] focus:outline-none"
        />
      </div>

      {loading ? (
        <div className="flex justify-center py-16 text-slate-400">
          <Loader2 className="h-7 w-7 animate-spin" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center shadow-card">
          <History className="mx-auto h-10 w-10 text-slate-300" />
          <h3 className="mt-3 text-base font-semibold text-[#101B33]">
            No conversations found
          </h3>
          <p className="mt-1 text-sm text-slate-500">
            Start a new AI legal research session to save conversations here.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((chat) => (
            <div
              key={chat._id}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-card hover:border-[#243B64]/40 transition-colors"
            >
              <div className="min-w-0 flex-1">
                <Link
                  to={`/chat/${chat._id}`}
                  className="text-base font-semibold text-[#101B33] hover:text-[#243B64]"
                >
                  {chat.title}
                </Link>
                {chat.lastMessagePreview && (
                  <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-600">
                    {chat.lastMessagePreview}
                  </p>
                )}

                <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1">
                    <MessageSquareText className="h-3.5 w-3.5 text-[#243B64]" />
                    {chat.messageCount} messages
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5 text-slate-400" />
                    {new Date(chat.lastMessageAt).toLocaleString()}
                  </span>
                  {chat.documentIds?.length > 0 && (
                    <span className="inline-flex items-center gap-1 rounded bg-[#F8F3E8] px-2 py-0.5 text-[11px] font-medium text-[#243B64]">
                      <FileText className="h-3 w-3 text-[#C6A15B]" />
                      {chat.documentIds.length} scoped doc
                      {chat.documentIds.length > 1 ? 's' : ''}
                    </span>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <Link
                  to={`/chat/${chat._id}`}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#243B64] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1D3154] transition-colors"
                >
                  Open Thread
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                <button
                  type="button"
                  onClick={() => handleDelete(chat._id, chat.title)}
                  className="rounded-lg border border-slate-200 p-2 text-slate-400 hover:border-red-200 hover:bg-red-50 hover:text-red-600 transition-colors"
                  title="Delete conversation"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

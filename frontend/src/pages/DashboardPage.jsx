import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FileText,
  BookOpen,
  Layers,
  MessageSquareText,
  Upload,
  Sparkles,
  ArrowRight,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Loader2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { chatAPI, documentAPI, healthAPI } from '../services/api';

export default function DashboardPage() {
  const { user, stats, refreshProfile } = useAuth();
  const [recentDocs, setRecentDocs] = useState([]);
  const [recentChats, setRecentChats] = useState([]);
  const [health, setHealth] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const loadDashboard = async () => {
      try {
        const [docsRes, chatsRes, healthRes] = await Promise.allSettled([
          documentAPI.list(),
          chatAPI.history(),
          healthAPI.check(),
          refreshProfile(),
        ]);
        if (!active) return;
        if (docsRes.status === 'fulfilled') {
          setRecentDocs((docsRes.value.documents || []).slice(0, 5));
        }
        if (chatsRes.status === 'fulfilled') {
          setRecentChats((chatsRes.value.chats || []).slice(0, 5));
        }
        if (healthRes.status === 'fulfilled') {
          setHealth(healthRes.value);
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    loadDashboard();
    return () => {
      active = false;
    };
  }, [refreshProfile]);

  const statCards = [
    {
      label: 'Indexed Documents',
      value: stats.totalDocuments ?? 0,
      sub: `${stats.readyDocuments ?? 0} ready for search`,
      icon: FileText,
    },
    {
      label: 'Pages Processed',
      value: stats.totalPages ?? 0,
      sub: 'Page-exact provenance',
      icon: BookOpen,
    },
    {
      label: 'Vector Chunks',
      value: stats.totalChunks ?? 0,
      sub: 'Gemini 768-d embeddings',
      icon: Layers,
    },
    {
      label: 'Research Threads',
      value: stats.totalChats ?? 0,
      sub: 'Saved in MongoDB',
      icon: MessageSquareText,
    },
  ];

  const showConfigBanner =
    health &&
    (!health.database?.connected || !health.configuration?.geminiConfigured);

  return (
    <div className="mx-auto max-w-7xl px-6 py-8 space-y-8">
      {/* Welcome Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#C6A15B]">
            Legal Research Overview
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold text-[#101B33]">
            Welcome back, {user?.name?.split(' ')[0] || 'Counsel'}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {user?.organization
              ? `${user.organization} • ${user.jurisdiction}`
              : user?.jurisdiction || 'Your Intelligent Legal Research Assistant'}
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <Link
            to="/documents"
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-[#101B33] shadow-sm hover:bg-slate-50 transition-colors"
          >
            <Upload className="h-4 w-4 text-[#243B64]" />
            Upload PDF
          </Link>
          <Link
            to="/chat"
            className="inline-flex items-center gap-2 rounded-lg bg-[#243B64] px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#1D3154] transition-colors"
          >
            <Sparkles className="h-4 w-4 text-[#C6A15B]" />
            New Research Chat
          </Link>
        </div>
      </div>

      {/* Config Alert if backend secrets are incomplete */}
      {showConfigBanner && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 flex items-start gap-3">
          <AlertTriangle className="h-5 w-5 shrink-0 text-amber-600 mt-0.5" />
          <div>
            <p className="font-semibold">Backend Configuration Required</p>
            <p className="mt-0.5 text-xs text-amber-800">
              {!health.database?.connected &&
                'MongoDB Atlas is not connected. '}
              {!health.configuration?.geminiConfigured &&
                'GEMINI_API_KEY is not configured. '}
              Update <code className="font-mono">backend/.env</code> and restart the API
              server to enable PDF indexing and AI chat.
            </p>
          </div>
        </div>
      )}

      {/* Statistics Cards */}
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="rounded-xl border border-slate-200 bg-white p-5 shadow-card"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  {card.label}
                </span>
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#243B64]/10 text-[#243B64]">
                  <Icon className="h-4 w-4" />
                </div>
              </div>
              <p className="mt-3 text-3xl font-bold text-[#101B33]">{card.value}</p>
              <p className="mt-1 text-xs text-slate-500">{card.sub}</p>
            </div>
          );
        })}
      </div>

      {/* Quick Actions */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Link
          to="/documents"
          className="group rounded-xl border border-slate-200 bg-white p-5 shadow-card hover:border-[#C6A15B] transition-colors"
        >
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-[#101B33]">
              Ingest Case PDFs
            </span>
            <ArrowRight className="h-4 w-4 text-slate-400 group-hover:text-[#C6A15B] transition-colors" />
          </div>
          <p className="mt-1.5 text-xs text-slate-600">
            Upload single or multiple legal PDFs for page-wise chunking and embedding.
          </p>
        </Link>

        <Link
          to="/chat"
          className="group rounded-xl border border-slate-200 bg-white p-5 shadow-card hover:border-[#C6A15B] transition-colors"
        >
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-[#101B33]">
              Ask AI Legal Assistant
            </span>
            <ArrowRight className="h-4 w-4 text-slate-400 group-hover:text-[#C6A15B] transition-colors" />
          </div>
          <p className="mt-1.5 text-xs text-slate-600">
            Query your uploaded agreements and briefs with grounded page citations.
          </p>
        </Link>

        <Link
          to="/history"
          className="group rounded-xl border border-slate-200 bg-white p-5 shadow-card hover:border-[#C6A15B] transition-colors"
        >
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-[#101B33]">
              Review Past Research
            </span>
            <ArrowRight className="h-4 w-4 text-slate-400 group-hover:text-[#C6A15B] transition-colors" />
          </div>
          <p className="mt-1.5 text-xs text-slate-600">
            Reopen previous legal research threads and inspect saved source citations.
          </p>
        </Link>
      </div>

      {/* Recent Documents & Recent Conversations */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Recent Documents */}
        <section className="rounded-xl border border-slate-200 bg-white shadow-card">
          <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
            <h2 className="text-base font-semibold text-[#101B33]">
              Recent Documents
            </h2>
            <Link
              to="/documents"
              className="text-xs font-semibold text-[#243B64] hover:text-[#C6A15B]"
            >
              View all
            </Link>
          </div>

          <div className="divide-y divide-slate-100">
            {loading ? (
              <div className="flex items-center justify-center py-10 text-slate-400">
                <Loader2 className="h-5 w-5 animate-spin" />
              </div>
            ) : recentDocs.length === 0 ? (
              <div className="px-6 py-10 text-center">
                <FileText className="mx-auto h-8 w-8 text-slate-300" />
                <p className="mt-2 text-sm font-medium text-slate-600">
                  No documents uploaded yet
                </p>
                <Link
                  to="/documents"
                  className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-[#243B64] hover:underline"
                >
                  Upload your first legal PDF
                </Link>
              </div>
            ) : (
              recentDocs.map((doc) => (
                <div
                  key={doc._id}
                  className="flex items-center justify-between gap-4 px-6 py-3.5 hover:bg-slate-50/70"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-[#101B33]">
                      {doc.title}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {doc.pageCount} pages • {doc.chunkCount} chunks • {doc.category}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                        doc.status === 'ready'
                          ? 'bg-emerald-50 text-emerald-700'
                          : doc.status === 'failed'
                          ? 'bg-red-50 text-red-700'
                          : 'bg-amber-50 text-amber-700'
                      }`}
                    >
                      {doc.status === 'ready' && (
                        <CheckCircle2 className="h-3 w-3" />
                      )}
                      {doc.status}
                    </span>
                    <Link
                      to={`/chat?doc=${doc._id}`}
                      className="rounded-md bg-[#243B64]/10 px-2.5 py-1 text-xs font-semibold text-[#243B64] hover:bg-[#243B64] hover:text-white transition-colors"
                    >
                      Ask AI
                    </Link>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        {/* Recent Conversations */}
        <section className="rounded-xl border border-slate-200 bg-white shadow-card">
          <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
            <h2 className="text-base font-semibold text-[#101B33]">
              Recent Conversations
            </h2>
            <Link
              to="/history"
              className="text-xs font-semibold text-[#243B64] hover:text-[#C6A15B]"
            >
              View history
            </Link>
          </div>

          <div className="divide-y divide-slate-100">
            {loading ? (
              <div className="flex items-center justify-center py-10 text-slate-400">
                <Loader2 className="h-5 w-5 animate-spin" />
              </div>
            ) : recentChats.length === 0 ? (
              <div className="px-6 py-10 text-center">
                <MessageSquareText className="mx-auto h-8 w-8 text-slate-300" />
                <p className="mt-2 text-sm font-medium text-slate-600">
                  No research conversations yet
                </p>
                <Link
                  to="/chat"
                  className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-[#243B64] hover:underline"
                >
                  Start a legal research session
                </Link>
              </div>
            ) : (
              recentChats.map((chat) => (
                <Link
                  key={chat._id}
                  to={`/chat/${chat._id}`}
                  className="flex items-center justify-between gap-4 px-6 py-3.5 hover:bg-slate-50/70 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-[#101B33]">
                      {chat.title}
                    </p>
                    <p className="mt-0.5 truncate text-xs text-slate-500">
                      {chat.lastMessagePreview || 'Open conversation'}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0 text-xs text-slate-400">
                    <Clock className="h-3.5 w-3.5" />
                    <span>
                      {new Date(chat.lastMessageAt).toLocaleDateString()}
                    </span>
                  </div>
                </Link>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

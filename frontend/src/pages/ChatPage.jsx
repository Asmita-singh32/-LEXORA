import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams, Link } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  Plus,
  Send,
  FileText,
  BookOpen,
  Scale,
  Trash2,
  Loader2,
  AlertCircle,
  Filter,
  Check,
  PanelRightOpen,
  PanelRightClose,
  MessageSquareText,
  Sparkles,
  AlertTriangle,
} from 'lucide-react';
import { chatAPI, documentAPI } from '../services/api';

const STARTER_PROMPTS = [
  'Summarize the key obligations, liability caps, and termination clauses in my documents.',
  'Identify all notice periods, deadlines, and governing law provisions.',
  'What indemnification obligations or exclusions are specified?',
];

export default function ChatPage() {
  const { chatId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [chats, setChats] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [activeChat, setActiveChat] = useState(null);
  const [selectedDocIds, setSelectedDocIds] = useState([]);
  const [activeSources, setActiveSources] = useState([]);
  const [selectedMsgId, setSelectedMsgId] = useState(null);

  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [loadingSidebar, setLoadingSidebar] = useState(true);
  const [loadingChat, setLoadingChat] = useState(false);
  const [error, setError] = useState('');
  const [showSourcesPanel, setShowSourcesPanel] = useState(true);
  const [showFilterMenu, setShowFilterMenu] = useState(false);

  const messagesEndRef = useRef(null);

  const readyDocuments = useMemo(
    () => documents.filter((d) => d.status === 'ready'),
    [documents]
  );

  const loadSidebarData = useCallback(async () => {
    try {
      const [historyRes, docsRes] = await Promise.all([
        chatAPI.history(),
        documentAPI.list(),
      ]);
      setChats(historyRes.chats || []);
      setDocuments(docsRes.documents || []);
    } catch (err) {
      setError(err.message || 'Failed to load workspace data.');
    } finally {
      setLoadingSidebar(false);
    }
  }, []);

  useEffect(() => {
    loadSidebarData();
  }, [loadSidebarData]);

  // Apply ?doc=<id> query param when starting a new chat from Document Library
  useEffect(() => {
    const docParam = searchParams.get('doc');
    if (docParam && !chatId) {
      setSelectedDocIds([docParam]);
    }
  }, [searchParams, chatId]);

  // Load selected chat thread
  useEffect(() => {
    if (!chatId) {
      setActiveChat(null);
      setActiveSources([]);
      setSelectedMsgId(null);
      return;
    }

    let active = true;
    const fetchChat = async () => {
      setLoadingChat(true);
      setError('');
      try {
        const res = await chatAPI.getById(chatId);
        if (!active) return;
        setActiveChat(res.chat);

        const scopedIds = (res.chat?.documentIds || []).map((d) =>
          typeof d === 'string' ? d : d._id
        );
        setSelectedDocIds(scopedIds);

        // Select the latest assistant message's sources by default
        const msgs = res.chat?.messages || [];
        const lastAssistant = [...msgs]
          .reverse()
          .find((m) => m.role === 'assistant');
        if (lastAssistant) {
          setSelectedMsgId(lastAssistant._id);
          setActiveSources(lastAssistant.sources || []);
        } else {
          setSelectedMsgId(null);
          setActiveSources([]);
        }
      } catch (err) {
        if (active) setError(err.message || 'Could not load conversation.');
      } finally {
        if (active) setLoadingChat(false);
      }
    };

    fetchChat();
    return () => {
      active = false;
    };
  }, [chatId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeChat?.messages?.length, sending]);

  const handleNewChat = () => {
    setActiveChat(null);
    setActiveSources([]);
    setSelectedMsgId(null);
    setError('');
    navigate('/chat');
  };

  const toggleDocFilter = (docId) => {
    setSelectedDocIds((prev) =>
      prev.includes(docId) ? prev.filter((id) => id !== docId) : [...prev, docId]
    );
  };

  const handleDeleteChat = async (e, idToDelete) => {
    e.stopPropagation();
    e.preventDefault();
    try {
      await chatAPI.remove(idToDelete);
      setChats((prev) => prev.filter((c) => c._id !== idToDelete));
      if (chatId === idToDelete) {
        handleNewChat();
      }
    } catch (err) {
      setError(err.message || 'Failed to delete conversation.');
    }
  };

  const handleSend = async (promptOverride) => {
    const text = (typeof promptOverride === 'string' ? promptOverride : input).trim();
    if (!text || sending) return;

    setError('');
    if (typeof promptOverride !== 'string') setInput('');
    setSending(true);

    // Optimistic user message display
    const optimisticMsg = {
      _id: `temp-${Date.now()}`,
      role: 'user',
      content: text,
      sources: [],
      createdAt: new Date().toISOString(),
    };

    setActiveChat((prev) =>
      prev
        ? { ...prev, messages: [...prev.messages, optimisticMsg] }
        : { title: text.slice(0, 60), messages: [optimisticMsg] }
    );

    try {
      const res = await chatAPI.send({
        message: text,
        chatId: activeChat?._id || undefined,
        documentIds: selectedDocIds,
      });

      setActiveChat(res.chat);
      const msgs = res.chat?.messages || [];
      const latestAssistant = msgs[msgs.length - 1];
      if (latestAssistant) {
        setSelectedMsgId(latestAssistant._id);
        setActiveSources(latestAssistant.sources || []);
      }

      loadSidebarData();
      if (!chatId && res.chat?._id) {
        navigate(`/chat/${res.chat._id}`, { replace: true });
      }
    } catch (err) {
      setError(err.message || 'Failed to get AI response.');
      setActiveChat((prev) =>
        prev
          ? {
              ...prev,
              messages: prev.messages.filter((m) => m._id !== optimisticMsg._id),
            }
          : null
      );
      if (typeof promptOverride !== 'string') setInput(text);
    } finally {
      setSending(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const messages = activeChat?.messages || [];

  return (
    <div className="flex h-[calc(100vh-3.5rem)] lg:h-screen overflow-hidden bg-[#F5F7FA]">
      {/* Chat Sidebar */}
      <aside className="hidden md:flex md:w-64 lg:w-72 flex-col border-r border-slate-200 bg-white">
        <div className="p-4 border-b border-slate-100">
          <button
            type="button"
            onClick={handleNewChat}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#243B64] px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#1D3154] transition-colors"
          >
            <Plus className="h-4 w-4 text-[#C6A15B]" />
            New Legal Research
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-1">
          <p className="px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Recent Threads
          </p>

          {loadingSidebar ? (
            <div className="flex justify-center py-8 text-slate-400">
              <Loader2 className="h-5 w-5 animate-spin" />
            </div>
          ) : chats.length === 0 ? (
            <p className="px-2 py-4 text-xs text-slate-500">
              Your research threads will appear here.
            </p>
          ) : (
            chats.map((c) => {
              const isSelected = chatId === c._id;
              return (
                <div
                  key={c._id}
                  onClick={() => navigate(`/chat/${c._id}`)}
                  className={`group flex items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-sm cursor-pointer transition-colors ${
                    isSelected
                      ? 'bg-[#243B64]/10 text-[#101B33] font-medium'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <MessageSquareText
                      className={`h-4 w-4 shrink-0 ${
                        isSelected ? 'text-[#243B64]' : 'text-slate-400'
                      }`}
                    />
                    <span className="truncate text-xs">{c.title}</span>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => handleDeleteChat(e, c._id)}
                    className="opacity-0 group-hover:opacity-100 rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600 transition-all"
                    title="Delete thread"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              );
            })
          )}
        </div>
      </aside>

      {/* Center Conversation Area */}
      <div className="flex flex-1 flex-col min-w-0 bg-white">
        {/* Top Bar */}
        <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-5 py-3.5">
          <div className="min-w-0">
            <h1 className="truncate text-base font-semibold text-[#101B33]">
              {activeChat?.title || 'AI Legal Research Assistant'}
            </h1>
            <p className="text-xs text-slate-500">
              {selectedDocIds.length > 0
                ? `Scoped to ${selectedDocIds.length} selected document${
                    selectedDocIds.length > 1 ? 's' : ''
                  }`
                : `Searching across all ${readyDocuments.length} ready document${
                    readyDocuments.length === 1 ? '' : 's'
                  }`}
            </p>
          </div>

          <div className="flex items-center gap-2">
            {/* Document Filter Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowFilterMenu((p) => !p)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                  selectedDocIds.length > 0
                    ? 'border-[#C6A15B] bg-[#F8F3E8] text-[#101B33]'
                    : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <Filter className="h-3.5 w-3.5" />
                <span>
                  Scope ({selectedDocIds.length === 0 ? 'All' : selectedDocIds.length})
                </span>
              </button>

              {showFilterMenu && (
                <div className="absolute right-0 mt-2 w-72 rounded-xl border border-slate-200 bg-white p-3 shadow-elevated z-30">
                  <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                    <span className="text-xs font-semibold text-[#101B33]">
                      Filter Source Documents
                    </span>
                    {selectedDocIds.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setSelectedDocIds([])}
                        className="text-[11px] font-semibold text-[#243B64] hover:underline"
                      >
                        Reset to All
                      </button>
                    )}
                  </div>
                  <div className="mt-2 max-h-56 overflow-y-auto space-y-1">
                    {readyDocuments.length === 0 ? (
                      <p className="py-3 text-center text-xs text-slate-500">
                        No ready documents in library.
                      </p>
                    ) : (
                      readyDocuments.map((doc) => {
                        const checked = selectedDocIds.includes(doc._id);
                        return (
                          <button
                            key={doc._id}
                            type="button"
                            onClick={() => toggleDocFilter(doc._id)}
                            className="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs hover:bg-slate-50"
                          >
                            <span className="truncate text-[#101B33] font-medium">
                              {doc.title}
                            </span>
                            <span
                              className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                                checked
                                  ? 'border-[#243B64] bg-[#243B64] text-white'
                                  : 'border-slate-300'
                              }`}
                            >
                              {checked && <Check className="h-3 w-3" />}
                            </span>
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setShowSourcesPanel((p) => !p)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              title="Toggle Legal Sources Panel"
            >
              {showSourcesPanel ? (
                <PanelRightClose className="h-3.5 w-3.5" />
              ) : (
                <PanelRightOpen className="h-3.5 w-3.5" />
              )}
              <span className="hidden sm:inline">Sources ({activeSources.length})</span>
            </button>
          </div>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="mx-5 mt-3 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Messages Thread */}
        <div className="flex-1 overflow-y-auto px-5 py-6 space-y-6 bg-[#F5F7FA]/60">
          {loadingChat ? (
            <div className="flex h-full items-center justify-center text-slate-400">
              <Loader2 className="h-6 w-6 animate-spin" />
            </div>
          ) : messages.length === 0 ? (
            <div className="mx-auto max-w-2xl py-10 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#101B33] text-[#C6A15B] shadow-sm">
                <Scale className="h-7 w-7" />
              </div>
              <h2 className="mt-4 text-xl font-bold text-[#101B33]">
                Grounded Legal Research
              </h2>
              <p className="mt-2 text-sm text-slate-600">
                Ask questions about your uploaded PDFs. LEXORA retrieves exact clauses via
                Atlas Vector Search and cites document names and page numbers.
              </p>

              {readyDocuments.length === 0 ? (
                <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
                  Your library has no indexed PDFs yet.{' '}
                  <Link
                    to="/documents"
                    className="font-semibold underline hover:text-[#243B64]"
                  >
                    Upload a legal PDF first
                  </Link>{' '}
                  to unlock semantic citations.
                </div>
              ) : (
                <div className="mt-6 grid gap-2.5 text-left">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 text-center">
                    Suggested Research Prompts
                  </p>
                  {STARTER_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => handleSend(prompt)}
                      className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-[#101B33] hover:border-[#C6A15B] hover:shadow-sm transition-all text-left"
                    >
                      <Sparkles className="h-4 w-4 shrink-0 text-[#C6A15B]" />
                      <span>{prompt}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            messages.map((msg) => {
              const isUser = msg.role === 'user';
              const isSelected = selectedMsgId === msg._id;
              return (
                <div
                  key={msg._id}
                  className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-3xl rounded-2xl px-5 py-4 shadow-card ${
                      isUser
                        ? 'bg-[#243B64] text-white'
                        : `bg-white border ${
                            isSelected ? 'border-[#C6A15B]' : 'border-slate-200'
                          } text-[#101B33]`
                    }`}
                  >
                    {!isUser && (
                      <div className="mb-2 flex items-center justify-between gap-4 border-b border-slate-100 pb-2">
                        <div className="flex items-center gap-2 text-xs font-semibold text-[#243B64]">
                          <Scale className="h-3.5 w-3.5 text-[#C6A15B]" />
                          <span>LEXORA Legal Analysis</span>
                        </div>
                        {msg.insufficientContext && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800">
                            <AlertTriangle className="h-3 w-3" />
                            Insufficient Context
                          </span>
                        )}
                      </div>
                    )}

                    {isUser ? (
                      <p className="text-sm whitespace-pre-wrap leading-relaxed">
                        {msg.content}
                      </p>
                    ) : (
                      <div className="legal-prose text-sm text-slate-800">
                        <ReactMarkdown remarkPlugins={[remarkGfm]}>
                          {msg.content}
                        </ReactMarkdown>
                      </div>
                    )}

                    {!isUser && msg.sources && msg.sources.length > 0 && (
                      <div className="mt-3 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap gap-1.5">
                          {msg.sources.slice(0, 4).map((src, i) => (
                            <span
                              key={`${src.documentId}-${src.pageNumber}-${i}`}
                              className="inline-flex items-center gap-1 rounded-md bg-[#F8F3E8] px-2 py-0.5 text-[11px] font-medium text-[#243B64]"
                            >
                              <FileText className="h-3 w-3 text-[#C6A15B]" />
                              {src.documentName}, p. {src.pageNumber}
                            </span>
                          ))}
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedMsgId(msg._id);
                            setActiveSources(msg.sources || []);
                            setShowSourcesPanel(true);
                          }}
                          className="text-xs font-semibold text-[#243B64] hover:text-[#C6A15B]"
                        >
                          Inspect {msg.sources.length} Source
                          {msg.sources.length > 1 ? 's' : ''}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}

          {sending && (
            <div className="flex justify-start">
              <div className="rounded-2xl border border-slate-200 bg-white px-5 py-4 shadow-card flex items-center gap-3 text-sm text-[#243B64]">
                <Loader2 className="h-4 w-4 animate-spin text-[#C6A15B]" />
                <span>Searching vectors &amp; drafting grounded citations...</span>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Message Composer */}
        <div className="border-t border-slate-200 bg-white p-4">
          <div className="mx-auto max-w-4xl">
            <div className="flex items-end gap-3 rounded-xl border border-slate-300 bg-[#F5F7FA] p-2.5 focus-within:border-[#243B64] focus-within:bg-white focus-within:ring-2 focus-within:ring-[#243B64]/15 transition-all">
              <textarea
                rows={2}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask a legal research question grounded in your PDFs (Enter to send, Shift+Enter for newline)..."
                className="flex-1 resize-none bg-transparent px-2 py-1 text-sm text-[#101B33] placeholder-slate-400 focus:outline-none"
              />
              <button
                type="button"
                disabled={!input.trim() || sending}
                onClick={() => handleSend()}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#243B64] text-white shadow-sm hover:bg-[#1D3154] disabled:opacity-40 transition-colors"
                aria-label="Send message"
              >
                {sending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
              </button>
            </div>
            <p className="mt-1.5 text-[11px] text-slate-400 text-center">
              LEXORA answers strictly from your uploaded documents and cites exact page numbers.
            </p>
          </div>
        </div>
      </div>

      {/* Right Legal Sources Panel */}
      {showSourcesPanel && (
        <aside className="hidden xl:flex xl:w-80 2xl:w-96 flex-col border-l border-slate-200 bg-white">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
            <div className="flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-[#C6A15B]" />
              <h2 className="text-sm font-semibold text-[#101B33]">
                Legal Sources &amp; Citations
              </h2>
            </div>
            <span className="rounded-full bg-[#243B64]/10 px-2 py-0.5 text-xs font-semibold text-[#243B64]">
              {activeSources.length}
            </span>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#F5F7FA]/40">
            {activeSources.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-center">
                <BookOpen className="mx-auto h-7 w-7 text-slate-300" />
                <p className="mt-2 text-xs font-medium text-slate-600">
                  No sources selected
                </p>
                <p className="mt-1 text-[11px] text-slate-400">
                  Ask a question or click &ldquo;Inspect Sources&rdquo; on any assistant reply
                  to audit retrieved passages.
                </p>
              </div>
            ) : (
              activeSources.map((src, index) => (
                <div
                  key={`${src.documentId}-${src.pageNumber}-${src.chunkIndex}-${index}`}
                  className="rounded-xl border border-slate-200 bg-white p-4 shadow-card"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-[#101B33]">
                        {src.documentName}
                      </p>
                      <div className="mt-1 flex items-center gap-2">
                        <span className="rounded bg-[#F8F3E8] px-2 py-0.5 text-[11px] font-semibold text-[#243B64]">
                          Page {src.pageNumber}
                        </span>
                        <span className="text-[11px] text-slate-400">
                          Match {(src.score * 100).toFixed(0)}%
                        </span>
                      </div>
                    </div>
                  </div>
                  <p className="mt-2.5 text-xs leading-relaxed text-slate-600 border-l-2 border-[#C6A15B]/60 pl-2.5">
                    {src.snippet}
                  </p>
                </div>
              ))
            )}
          </div>
        </aside>
      )}
    </div>
  );
}

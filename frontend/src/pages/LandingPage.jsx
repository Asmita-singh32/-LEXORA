import { Link } from 'react-router-dom';
import {
  Scale,
  FileText,
  Search,
  ShieldCheck,
  Sparkles,
  BookOpen,
  ArrowRight,
  CheckCircle2,
  Layers,
  Lock,
} from 'lucide-react';
import BrandLogo from '../components/BrandLogo';
import { useAuth } from '../context/AuthContext';

const features = [
  {
    icon: FileText,
    title: 'Page-by-Page PDF Ingestion',
    description:
      'Upload briefs, contracts, statutes, and judgments. LEXORA extracts text page by page while preserving exact page boundaries.',
  },
  {
    icon: Search,
    title: 'MongoDB Atlas Vector Search',
    description:
      'Semantic retrieval powered by Gemini embeddings (gemini-embedding-001) surfaces the exact legal clauses relevant to your query.',
  },
  {
    icon: BookOpen,
    title: 'Verifiable Page Citations',
    description:
      'Every answer cites the exact source document name and page number—never fabricated, always auditable in the sources panel.',
  },
  {
    icon: Sparkles,
    title: 'Executive Legal Summaries',
    description:
      'Distill lengthy filings and commercial agreements into structured memos covering issues, obligations, dates, and risks.',
  },
  {
    icon: Layers,
    title: 'Multi-Document Scoping',
    description:
      'Research across your entire legal library or filter a conversation to specific case files and exhibits.',
  },
  {
    icon: Lock,
    title: 'Strict Workspace Isolation',
    description:
      'Protected by JWT authentication, bcrypt password hashing, and user-scoped vector filtering at the database layer.',
  },
];

export default function LandingPage() {
  const { isAuthenticated } = useAuth();

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F7FA] text-[#101B33]">
      {/* Navigation */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <Link to="/">
            <BrandLogo dark />
          </Link>
          <div className="flex items-center gap-3">
            {isAuthenticated ? (
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-2 rounded-lg bg-[#243B64] px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-[#1D3154] transition-colors"
              >
                Open Dashboard
                <ArrowRight className="h-4 w-4 text-[#C6A15B]" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded-lg px-4 py-2 text-sm font-semibold text-[#243B64] hover:bg-slate-100 transition-colors"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="inline-flex items-center gap-2 rounded-lg bg-[#243B64] px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-[#1D3154] transition-colors"
                >
                  Get Started
                  <ArrowRight className="h-4 w-4 text-[#C6A15B]" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-[#101B33] text-white">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(198,161,91,0.16),transparent_48%)]" />
        <div className="relative mx-auto grid max-w-7xl gap-12 px-6 py-20 lg:grid-cols-12 lg:items-center lg:py-24">
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#C6A15B]/40 bg-[#243B64]/60 px-3.5 py-1.5 text-xs font-medium text-[#D9BA7C]">
              <Scale className="h-3.5 w-3.5 text-[#C6A15B]" />
              <span>Grounded RAG Architecture for Legal Teams</span>
            </div>

            <h1 className="mt-6 text-4xl font-bold tracking-tight text-white sm:text-5xl leading-[1.15]">
              Your Intelligent Legal Research Assistant.
            </h1>

            <p className="mt-5 max-w-2xl text-base sm:text-lg leading-relaxed text-slate-300">
              LEXORA transforms lengthy contracts, court filings, and statutory PDFs into an
              auditable research workspace—delivering grounded Gemini analysis with exact
              document and page citations.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link
                to={isAuthenticated ? '/dashboard' : '/register'}
                className="inline-flex items-center gap-2 rounded-lg bg-[#C6A15B] px-6 py-3 text-sm font-semibold text-[#101B33] shadow-md hover:bg-[#D9BA7C] transition-colors"
              >
                {isAuthenticated ? 'Go to Workspace' : 'Start Legal Research'}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/login"
                className="inline-flex items-center gap-2 rounded-lg border border-white/20 bg-white/5 px-6 py-3 text-sm font-semibold text-white hover:bg-white/10 transition-colors"
              >
                Sign In to Account
              </Link>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-300">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-[#C6A15B]" />
                Zero fabricated citations
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-[#C6A15B]" />
                Page-level chunk provenance
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-[#C6A15B]" />
                Multi-PDF semantic search
              </span>
            </div>
          </div>

          {/* Interactive Workspace Preview Card */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-white/15 bg-[#182747]/90 p-5 shadow-elevated backdrop-blur">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#C6A15B]" />
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-200">
                    Grounded Research Output
                  </span>
                </div>
                <span className="rounded bg-[#243B64] px-2 py-0.5 text-[11px] font-medium text-[#D9BA7C]">
                  3 Sources Verified
                </span>
              </div>

              <div className="mt-4 space-y-3 text-xs">
                <div className="rounded-lg bg-[#101B33] p-3 border border-white/10">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-[#C6A15B]">
                    Research Query
                  </p>
                  <p className="mt-1 text-slate-200">
                    What are the indemnification caps and notice periods under the Master
                    Services Agreement?
                  </p>
                </div>

                <div className="rounded-lg bg-white p-3.5 text-[#101B33] shadow-sm">
                  <p className="font-semibold text-[#243B64]">Grounded Legal Analysis</p>
                  <p className="mt-1.5 leading-relaxed text-slate-700">
                    Under Section 11.2, Provider&apos;s aggregate indemnification liability is
                    capped at fees paid during the preceding 12 months, excluding IP
                    infringement claims{' '}
                    <span className="inline-flex items-center rounded bg-[#F8F3E8] px-1.5 py-0.5 font-medium text-[#243B64]">
                      [Enterprise_MSA.pdf, p. 14]
                    </span>
                    . Written notice must be delivered within 15 business days{' '}
                    <span className="inline-flex items-center rounded bg-[#F8F3E8] px-1.5 py-0.5 font-medium text-[#243B64]">
                      [Enterprise_MSA.pdf, p. 15]
                    </span>
                    .
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section className="mx-auto max-w-7xl px-6 py-20">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#C6A15B]">
            Platform Capabilities
          </p>
          <h2 className="mt-2 text-3xl font-bold text-[#101B33]">
            Engineered for Precision Legal Discovery
          </h2>
          <p className="mt-3 text-slate-600">
            Every stage of the LEXORA RAG pipeline is designed to preserve legal provenance—from
            PDF page parsing to vector retrieval and citation verification.
          </p>
        </div>

        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((feat) => {
            const Icon = feat.icon;
            return (
              <div
                key={feat.title}
                className="rounded-xl border border-slate-200 bg-white p-6 shadow-card hover:border-[#C6A15B]/60 transition-colors"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-[#243B64]/10 text-[#243B64]">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-base font-semibold text-[#101B33]">
                  {feat.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {feat.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Pipeline Overview */}
      <section className="border-t border-slate-200 bg-white py-16">
        <div className="mx-auto max-w-7xl px-6">
          <div className="rounded-2xl bg-[#101B33] p-8 sm:p-10 text-white flex flex-col lg:flex-row lg:items-center lg:justify-between gap-8">
            <div className="max-w-xl">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#C6A15B]">
                <ShieldCheck className="h-4 w-4" />
                <span>Ready for Your Case Files</span>
              </div>
              <h2 className="mt-2 text-2xl font-bold">
                Turn raw legal PDFs into searchable, cited intelligence.
              </h2>
              <p className="mt-2 text-sm text-slate-300">
                Create your workspace account, upload contracts or case briefs, and query them
                with Gemini AI backed by MongoDB Atlas Vector Search.
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap gap-3">
              <Link
                to="/register"
                className="inline-flex items-center gap-2 rounded-lg bg-[#C6A15B] px-5 py-3 text-sm font-semibold text-[#101B33] hover:bg-[#D9BA7C] transition-colors"
              >
                Create Free Account
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto border-t border-slate-200 bg-white py-6">
        <div className="mx-auto flex max-w-7xl flex-col sm:flex-row items-center justify-between gap-4 px-6 text-xs text-slate-500">
          <div className="flex items-center gap-2 font-medium text-[#101B33]">
            <Scale className="h-4 w-4 text-[#C6A15B]" />
            <span>LEXORA — Your Intelligent Legal Research Assistant</span>
          </div>
          <p>
            Powered by Google Gemini API, MongoDB Atlas Vector Search &amp; Custom JS RAG.
          </p>
        </div>
      </footer>
    </div>
  );
}

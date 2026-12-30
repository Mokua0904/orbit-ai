import Link from "next/link";

const bullets = [
  "FastAPI control plane + Next.js tenant & admin apps",
  "Organizations, memberships & org-scoped JWTs",
  "pgvector knowledge base with grounded citations",
  "Local Ollama (llama3.2 + nomic-embed-text) or gateway",
  "API keys, audit logs, rate limiting & quotas",
  "Stripe billing hooks & feature-flagged modules",
];

const modules = [
  {
    badge: "RAG",
    badgeColor: "bg-emerald-600",
    tagColor: "bg-emerald-50 text-emerald-700",
    header: "from-emerald-500 via-teal-600 to-cyan-700",
    title: "Knowledge Base (RAG)",
    desc: "Upload TXT, PDF, DOCX or raw text. Auto-chunk, embed with Ollama and answer questions with source citations.",
    stat1: "pgvector · HNSW cosine index",
    stat2: "768-dim nomic-embed-text",
  },
  {
    badge: "CHAT",
    badgeColor: "bg-amber-500",
    tagColor: "bg-amber-50 text-amber-700",
    header: "from-amber-400 via-orange-500 to-rose-600",
    title: "AI Chat & Agents",
    desc: "Threaded conversations with per-org token quotas, model switching, RAG toggle and tool-using agents.",
    stat1: "Streaming-ready chat threads",
    stat2: "Monthly token quota tracking",
  },
  {
    badge: "TENANT",
    badgeColor: "bg-blue-600",
    tagColor: "bg-sky-50 text-sky-700",
    header: "from-sky-500 via-blue-600 to-indigo-700",
    title: "Multi-Tenant Workspaces",
    desc: "Every row isolated by org_id. Org-scoped JWTs, invitations and role-based scopes for Owner, Admin and Member.",
    stat1: "Shared Postgres, strict org_id",
    stat2: "Instant org token switching",
  },
  {
    badge: "CONTROL",
    badgeColor: "bg-rose-600",
    tagColor: "bg-rose-50 text-rose-700",
    header: "from-rose-500 via-red-600 to-slate-800",
    title: "API Keys, Audit & Billing",
    desc: "Per-org scoped API keys, Redis rate limiting, mutation audit logs, Stripe billing hooks and an admin portal.",
    stat1: "X-API-Key + CSRF protection",
    stat2: "Health checks & admin backoffice",
  },
];

export default function HomePage() {
  return (
    <main className="min-h-screen bg-background text-foreground">
      {/* Top bar */}
      <header className="border-b border-border bg-white/90 backdrop-blur dark:bg-background/90">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <Link href="/" className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-sky-500 to-blue-700 text-sm font-bold text-white shadow">
              O
            </span>
            <span className="text-lg font-bold tracking-tight">
              Orbit<span className="text-primary">AI</span>
            </span>
          </Link>

          <nav className="hidden items-center gap-6 text-sm font-medium text-muted-foreground md:flex">
            <a href="#modules" className="transition hover:text-primary">
              Modules
            </a>
            <a href="#platform" className="transition hover:text-primary">
              Platform
            </a>
            <Link href="/dashboard" className="transition hover:text-primary">
              Workspace
            </Link>
            <a
              href="http://localhost:8000/docs"
              target="_blank"
              rel="noreferrer"
              className="transition hover:text-primary"
            >
              API Docs
            </a>
          </nav>

          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition hover:bg-muted hover:text-foreground"
            >
              Sign in
            </Link>
            <Link
              href="/register"
              className="rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground shadow transition hover:bg-primary/90"
            >
              Get started
            </Link>
          </div>
        </div>
      </header>

      {/* Hero + blue gradient panel */}
      <section
        id="platform"
        className="mx-auto max-w-7xl px-6 pb-14 pt-8"
      >
        <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
          {/* Left blue gradient panel */}
          <div className="flex flex-col justify-between rounded-xl bg-gradient-to-br from-[#0277bd] via-[#0288d1] to-[#01579b] p-7 text-white shadow-lg">
            <div>
              <div className="mb-4 flex items-center gap-2">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-lg font-bold ring-1 ring-white/30">
                  O
                </span>
                <div>
                  <div className="text-xl font-extrabold tracking-tight">
                    OrbitAI
                  </div>
                  <div className="text-xs text-sky-100">
                    multi-tenant ai saas platform
                  </div>
                </div>
              </div>

              <h2 className="mt-6 text-2xl font-bold leading-snug">
                Multi-Tenant AI SaaS
                <br />
                Control Plane &amp; Workspace
              </h2>

              {/* Tech badges */}
              <div className="mt-5 grid grid-cols-4 gap-2">
                {["PY", "TS", "NEXT", "PG"].map((t) => (
                  <span
                    key={t}
                    className="flex h-11 items-center justify-center rounded-lg bg-white/15 text-[11px] font-bold ring-1 ring-white/25"
                  >
                    {t}
                  </span>
                ))}
              </div>

              <ul className="mt-6 space-y-2.5 text-sm text-sky-50">
                {bullets.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-sky-200" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/register"
                className="rounded-md bg-white px-4 py-2 text-sm font-semibold text-blue-700 shadow transition hover:bg-sky-50"
              >
                Launch Workspace
              </Link>
              <a
                href="http://localhost:8000/docs"
                target="_blank"
                rel="noreferrer"
                className="rounded-md border border-white/40 px-4 py-2 text-sm font-semibold text-white transition hover:bg-white/10"
              >
                Open API Docs
              </a>
            </div>
          </div>

          {/* Right dark hero + overlapping bar */}
          <div className="flex flex-col">
            <div className="flex flex-1 flex-col items-center justify-center rounded-xl bg-[#1d2228] px-6 py-16 text-center shadow-inner">
              <p className="text-xs font-semibold uppercase tracking-[0.25em] text-sky-400">
                OrbitAI Workspace
              </p>
              <h1 className="mt-3 text-3xl font-extrabold uppercase tracking-wider text-slate-100 sm:text-4xl">
                Find Your AI Orbit
              </h1>
              <p className="mt-3 max-w-xl text-sm text-slate-400">
                Organize teams, upload knowledge, chat with Ollama models and
                expose secure APIs — all inside one isolated tenant boundary.
              </p>

              <div className="mt-7 flex flex-wrap justify-center gap-3">
                <Link
                  href="/register"
                  className="rounded-md bg-[#e0e0e0] px-5 py-2.5 text-sm font-semibold text-slate-900 transition hover:bg-white"
                >
                  Create Organization
                </Link>
                <Link
                  href="/login"
                  className="rounded-md border border-slate-600 bg-slate-800 px-5 py-2.5 text-sm font-semibold text-slate-100 transition hover:bg-slate-700"
                >
                  Sign In
                </Link>
              </div>
            </div>

            {/* Overlapping white quick bar */}
            <div className="relative z-10 -mt-7 mx-4 rounded-lg border border-border bg-white p-4 shadow-lg sm:mx-8 dark:bg-[#18212c]">
              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Knowledge Base
                  </div>
                  <div className="text-sm font-medium">
                    Upload &amp; embed documents
                  </div>
                </div>
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    AI Chat &amp; RAG
                  </div>
                  <div className="text-sm font-medium">
                    Grounded answers with citations
                  </div>
                </div>
                <div className="flex items-center justify-end gap-2">
                  <Link
                    href="/dashboard"
                    className="rounded bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground hover:bg-primary/90"
                  >
                    Open Dashboard
                  </Link>
                  <Link
                    href="/register"
                    className="rounded border border-border px-3 py-1.5 text-xs font-semibold transition hover:bg-muted"
                  >
                    New Org
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4-card module grid */}
      <section id="modules" className="mx-auto max-w-7xl px-6 pb-20">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-rose-600">
              Platform Modules
            </p>
            <h2 className="text-2xl font-bold tracking-tight">
              Everything Included in OrbitAI
            </h2>
          </div>
          <div className="flex gap-2">
            <span className="rounded bg-rose-600 px-3 py-1 text-xs font-semibold text-white">
              Feature-Flagged
            </span>
            <span className="rounded bg-blue-600 px-3 py-1 text-xs font-semibold text-white">
              Multi-Tenant
            </span>
          </div>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {modules.map((m) => (
            <div
              key={m.title}
              className="flex flex-col overflow-hidden rounded-lg border border-border bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md dark:bg-[#141c26]"
            >
              <div
                className={`relative flex h-32 items-end bg-gradient-to-br ${m.header} p-4`}
              >
                <span
                  className={`absolute left-3 top-3 rounded px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white ${m.badgeColor}`}
                >
                  {m.badge}
                </span>
                <div className="text-base font-bold text-white/95">
                  {m.title}
                </div>
              </div>

              <div className="flex flex-1 flex-col p-4">
                <span
                  className={`mb-2 inline-block w-fit rounded px-2 py-0.5 text-[11px] font-semibold ${m.tagColor}`}
                >
                  Active Module
                </span>
                <p className="text-sm text-muted-foreground">{m.desc}</p>

                <div className="mt-4 space-y-1 border-t border-border pt-3 text-xs text-muted-foreground">
                  <div>{m.stat1}</div>
                  <div>{m.stat2}</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border bg-white dark:bg-background">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-6 py-6 text-sm text-muted-foreground sm:flex-row">
          <div>
            <strong className="text-foreground">OrbitAI</strong> — Multi-tenant
            AI SaaS platform
          </div>
          <div className="flex gap-4">
            <Link href="/login" className="hover:text-primary">
              Sign in
            </Link>
            <Link href="/register" className="hover:text-primary">
              Register
            </Link>
            <a href="http://localhost:8000/docs" className="hover:text-primary">
              API Docs
            </a>
          </div>
        </div>
      </footer>
    </main>
  );
}
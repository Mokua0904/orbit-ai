"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import type { ApiError } from "@/lib/api";
import {
  askKnowledge,
  createTextDocument,
  deleteDocument,
  listDocuments,
  uploadDocument,
  type AskResponse,
  type DocumentItem,
} from "@/lib/knowledge";

export default function KnowledgePage() {
  const params = useParams<{ slug: string }>();
  const slug = params?.slug as string;

  const [docs, setDocs] = useState<DocumentItem[]>([]);
  const [loadingDocs, setLoadingDocs] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Text document form
  const [title, setTitle] = useState("");
  const [text, setText] = useState("");
  const [savingText, setSavingText] = useState(false);

  // File upload form
  const [file, setFile] = useState<File | null>(null);
  const [fileTitle, setFileTitle] = useState("");
  const [uploading, setUploading] = useState(false);

  // Ask form
  const [question, setQuestion] = useState("");
  const [asking, setAsking] = useState(false);
  const [answer, setAnswer] = useState<AskResponse | null>(null);

  const refresh = useCallback(async () => {
    if (!slug) return;
    setLoadingDocs(true);
    try {
      const data = await listDocuments(slug);
      setDocs(data);
      setError(null);
    } catch (err) {
      const e = err as ApiError;
      setError(e.detail ?? "Failed to load documents");
    } finally {
      setLoadingDocs(false);
    }
  }, [slug]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  async function handleCreateText(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !text.trim()) return;
    setSavingText(true);
    setError(null);
    try {
      await createTextDocument(slug, { title: title.trim(), text: text.trim() });
      setTitle("");
      setText("");
      await refresh();
    } catch (err) {
      const er = err as ApiError;
      setError(er.detail ?? "Failed to create document");
    } finally {
      setSavingText(false);
    }
  }

  async function handleUpload(e: React.FormEvent) {
    e.preventDefault();
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      await uploadDocument(slug, file, fileTitle);
      setFile(null);
      setFileTitle("");
      await refresh();
    } catch (err) {
      const er = err as ApiError;
      setError(er.detail ?? "Upload failed");
    } finally {
      setUploading(false);
    }
  }

  async function handleDelete(id: string) {
    setError(null);
    try {
      await deleteDocument(slug, id);
      await refresh();
    } catch (err) {
      const er = err as ApiError;
      setError(er.detail ?? "Delete failed");
    }
  }

  async function handleAsk(e: React.FormEvent) {
    e.preventDefault();
    if (!question.trim()) return;
    setAsking(true);
    setError(null);
    setAnswer(null);
    try {
      const res = await askKnowledge(slug, { question: question.trim() });
      setAnswer(res);
    } catch (err) {
      const er = err as ApiError;
      setError(er.detail ?? "Failed to get answer");
    } finally {
      setAsking(false);
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Knowledge Base</h1>
        <p className="text-sm text-muted-foreground">
          Upload documents and ask CashflowAi questions about them (RAG via Ollama).
        </p>
      </div>

      {error && (
        <div className="rounded-lg border border-red-500/40 bg-red-500/10 p-4 text-sm text-red-400">
          {error}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Add text document */}
        <form
          onSubmit={handleCreateText}
          className="space-y-4 rounded-xl border border-border bg-card p-6"
        >
          <h2 className="font-medium">Add text document</h2>
          <div className="space-y-1">
            <label className="text-xs text-muted-foreground">Title</label>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Refund policy"
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs text-muted-foreground">Content</label>
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={5}
              placeholder="Paste text here..."
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
            />
          </div>
          <Button type="submit" disabled={savingText || !title.trim() || !text.trim()}>
            {savingText ? "Saving..." : "Save document"}
          </Button>
        </form>

        {/* Upload file */}
        <form
          onSubmit={handleUpload}
          className="space-y-4 rounded-xl border border-border bg-card p-6"
        >
          <h2 className="font-medium">Upload file (TXT / PDF / DOCX)</h2>
          <div className="space-y-1">
            <label className="text-xs text-muted-foreground">Optional title</label>
            <input
              value={fileTitle}
              onChange={(e) => setFileTitle(e.target.value)}
              placeholder="Leave empty to use filename"
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs text-muted-foreground">File</label>
            <input
              type="file"
              accept=".txt,.md,.pdf,.docx"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
            />
          </div>
          <Button type="submit" disabled={uploading || !file}>
            {uploading ? "Uploading..." : "Upload & embed"}
          </Button>
        </form>
      </div>

      {/* Ask RAG */}
      <form
        onSubmit={handleAsk}
        className="space-y-4 rounded-xl border border-border bg-card p-6"
      >
        <h2 className="font-medium">Ask a question</h2>
        <div className="flex gap-3">
          <input
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="How many days do customers have for a refund?"
            className="flex-1 rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
          />
          <Button type="submit" disabled={asking || !question.trim()}>
            {asking ? "Thinking..." : "Ask"}
          </Button>
        </div>

        {answer && (
          <div className="space-y-4 rounded-lg border border-border bg-background/60 p-4">
            <div className="text-sm whitespace-pre-wrap">{answer.answer}</div>
            <div className="text-xs text-muted-foreground">
              model: {answer.model} · tokens in/out: {answer.tokens_in}/{answer.tokens_out}
            </div>
            {answer.citations.length > 0 && (
              <div className="space-y-2">
                <div className="text-xs font-medium text-muted-foreground">Sources</div>
                {answer.citations.map((c, i) => (
                  <div
                    key={`${c.document_id}-${c.chunk_index}-${i}`}
                    className="rounded border border-border/70 p-2 text-xs"
                  >
                    <div className="font-medium">
                      {c.title} #{c.chunk_index} (score {c.score})
                    </div>
                    <div className="text-muted-foreground">{c.snippet}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </form>

      {/* Document list */}
      <div className="rounded-xl border border-border bg-card p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-medium">Documents ({docs.length})</h2>
          <Button variant="ghost" size="sm" onClick={refresh}>
            Refresh
          </Button>
        </div>

        {loadingDocs ? (
          <div className="text-sm text-muted-foreground">Loading...</div>
        ) : docs.length === 0 ? (
          <div className="text-sm text-muted-foreground">No documents yet.</div>
        ) : (
          <div className="space-y-2">
            {docs.map((doc) => (
              <div
                key={doc.id}
                className="flex items-center justify-between rounded-lg border border-border/70 px-4 py-3 text-sm"
              >
                <div>
                  <div className="font-medium">{doc.title}</div>
                  <div className="text-xs text-muted-foreground">
                    {doc.filename} · {doc.status} · {doc.size_bytes} bytes
                  </div>
                  {doc.error && (
                    <div className="text-xs text-red-400">{doc.error}</div>
                  )}
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleDelete(doc.id)}
                >
                  Delete
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
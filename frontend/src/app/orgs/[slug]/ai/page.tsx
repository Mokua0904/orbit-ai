"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useParams } from "next/navigation";
import { motion } from "framer-motion";
import {
  createThread,
  deleteThread,
  getThread,
  listModels,
  listThreads,
  sendMessageStream,
  type Message,
  type ModelInfo,
  type ModelsList,
  type Thread,
} from "@/lib/ai";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { frontendFeatures } from "@/lib/features";
import type { ApiError } from "@/lib/api";

function formatCost(value: string | number | undefined): string {
  if (value === undefined) return "$0";
  const n = typeof value === "string" ? parseFloat(value) : value;
  if (Number.isNaN(n) || n === 0) return "$0";
  if (n < 0.0001) return `$${(n * 1_000_000).toFixed(2)}µ`;
  if (n < 0.01) return `$${(n * 1000).toFixed(3)}m`;
  return `$${n.toFixed(4)}`;
}

export default function AIChatPage() {
  const params = useParams<{ slug: string }>();
  const slug = params?.slug as string;
  const aiEnabled = frontendFeatures.aiChat;

  const [models, setModels] = useState<ModelsList | null>(null);
  const [selectedModel, setSelectedModel] = useState<string>("");
  const [threads, setThreads] = useState<Thread[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [useRag, setUseRag] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [streamingReply, setStreamingReply] = useState<string | null>(null);
  const [usage, setUsage] = useState<{
    used: number;
    limit: number | null;
  } | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const groupedModels = useMemo(() => {
    const out: Record<string, ModelInfo[]> = {};
    for (const m of models?.models ?? []) {
      (out[m.family] ??= []).push(m);
    }
    return out;
  }, [models]);

  async function reloadModels() {
    if (!aiEnabled) return;
    try {
      const result = await listModels(slug);
      setModels(result);
      setSelectedModel((prev) => prev || result.default_model);
    } catch (err) {
      setError((err as ApiError).detail ?? "Failed to load models");
    }
  }

  async function reloadThreads() {
    if (!aiEnabled) return;
    try {
      setThreads(await listThreads(slug));
    } catch (err) {
      setError((err as ApiError).detail ?? "Failed to load threads");
    }
  }

  async function loadThread(id: string) {
    setActiveId(id);
    setError(null);
    try {
      const detail = await getThread(slug, id);
      setMessages(detail.messages);
      if (detail.thread.default_model) {
        setSelectedModel(detail.thread.default_model);
      }
    } catch (err) {
      setError((err as ApiError).detail ?? "Failed to load thread");
    }
  }

  useEffect(() => {
    reloadModels();
    reloadThreads();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, streamingReply]);

  async function handleNewThread(): Promise<Thread | null> {
    try {
      const thread = await createThread(slug, {
        default_model: selectedModel || undefined,
      });
      await reloadThreads();
      setActiveId(thread.id);
      setMessages([]);
      return thread;
    } catch (err) {
      setError((err as ApiError).detail ?? "Could not create thread");
      return null;
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this conversation?")) return;
    try {
      await deleteThread(slug, id);
      await reloadThreads();
      if (id === activeId) {
        setActiveId(null);
        setMessages([]);
      }
    } catch (err) {
      setError((err as ApiError).detail ?? "Could not delete");
    }
  }

  async function handleSend(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!input.trim() || busy) return;

    const content = input;
    setInput("");
    setBusy(true);
    setError(null);
    setStreamingReply("");

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      let threadId = activeId;
      if (!threadId) {
        const created = await handleNewThread();
        if (!created) {
          setStreamingReply(null);
          return;
        }
        threadId = created.id;
      }

      await sendMessageStream(
        slug,
        threadId,
        content,
        { model: selectedModel || undefined, useRag },
        {
          onUserMessage: (msg) => {
            setMessages((prev) =>
              prev.some((m) => m.id === msg.id) ? prev : [...prev, msg],
            );
          },
          onDelta: (text) => {
            setStreamingReply((prev) => (prev ?? "") + text);
          },
          onDone: (result) => {
            setMessages((prev) => [...prev, result.assistant_message]);
            setStreamingReply(null);
            setUsage({
              used: result.monthly_tokens_used,
              limit: result.monthly_token_limit,
            });
            void reloadThreads();
          },
          onError: (detail) => {
            setError(detail);
            setStreamingReply(null);
          },
        },
        controller.signal,
      );
    } catch (err) {
      if ((err as { name?: string })?.name !== "AbortError") {
        const er = err as ApiError;
        setError(er.detail ?? "Send failed");
      }
      setStreamingReply(null);
    } finally {
      abortRef.current = null;
      setBusy(false);
    }
  }

  function handleStop() {
    abortRef.current?.abort();
  }

  if (!aiEnabled) {
    return (
      <Card>
        <CardContent className="p-6 text-sm text-muted-foreground">
          AI chat is disabled in this environment.
        </CardContent>
      </Card>
    );
  }

  const usagePercent =
    usage?.limit && usage.limit > 0
      ? Math.min(100, Math.round((usage.used / usage.limit) * 100))
      : null;

  return (
    <motion.section
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="grid h-[calc(100vh-12rem)] grid-cols-1 gap-4 md:grid-cols-[260px_1fr]"
    >
      <aside className="overflow-y-auto rounded-md border border-border">
        <div className="flex items-center justify-between border-b border-border p-3">
          <h2 className="text-sm font-medium">Conversations</h2>
          <Button size="sm" onClick={handleNewThread}>
            +
          </Button>
        </div>
        <ul className="divide-y divide-border">
          {threads.map((t) => (
            <li
              key={t.id}
              className={cn(
                "flex items-center justify-between gap-2 px-3 py-2 text-sm",
                activeId === t.id ? "bg-muted" : "hover:bg-muted/60",
              )}
            >
              <button
                onClick={() => loadThread(t.id)}
                className="flex-1 truncate text-left"
              >
                <span>{t.title}</span>
                {t.default_model && (
                  <span className="ml-2 text-xs text-muted-foreground">
                    {t.default_model}
                  </span>
                )}
              </button>
              <button
                onClick={() => handleDelete(t.id)}
                className="text-xs text-muted-foreground hover:text-destructive"
                aria-label="Delete"
              >
                ×
              </button>
            </li>
          ))}
          {threads.length === 0 && (
            <li className="px-3 py-4 text-xs text-muted-foreground">
              No conversations yet.
            </li>
          )}
        </ul>
      </aside>

      <div className="flex min-h-0 flex-col rounded-md border border-border">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-2 text-xs">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <span className="text-muted-foreground">Model</span>
              <select
                value={selectedModel}
                onChange={(e) => setSelectedModel(e.target.value)}
                className="h-8 rounded-md border border-border bg-background px-2"
              >
                {models === null ? (
                  <option>Loading…</option>
                ) : Object.keys(groupedModels).length === 0 ? (
                  <option value={models.default_model}>
                    {models.default_model}
                  </option>
                ) : (
                  Object.entries(groupedModels).map(([family, list]) => (
                    <optgroup key={family} label={family}>
                      {list.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name}
                          {m.free ? " · free" : ""}
                        </option>
                      ))}
                    </optgroup>
                  ))
                )}
              </select>
            </div>

            <label className="flex cursor-pointer items-center gap-2 rounded-md border border-border px-2 py-1.5">
              <input
                type="checkbox"
                checked={useRag}
                onChange={(e) => setUseRag(e.target.checked)}
                className="accent-primary"
              />
              <span>Use Knowledge (RAG)</span>
            </label>
          </div>

          <div className="flex items-center gap-3">
            {usage && (
              <div className="flex items-center gap-2">
                <span className="text-muted-foreground">
                  {usage.used.toLocaleString()} /{" "}
                  {usage.limit ? usage.limit.toLocaleString() : "∞"} tokens
                </span>
                {usagePercent !== null && (
                  <div className="h-1.5 w-20 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full bg-primary"
                      style={{ width: `${usagePercent}%` }}
                    />
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-4">
          {error && <p className="text-sm text-destructive">{error}</p>}
          {messages.length === 0 && streamingReply === null && (
            <div className="flex h-full items-center justify-center">
              <p className="text-sm text-muted-foreground">
                Start a new conversation. Enable “Use Knowledge (RAG)” to answer
                from your uploaded documents.
              </p>
            </div>
          )}
          {messages.map((m) => {
            const citations = m.extra?.citations ?? [];
            return (
              <div
                key={m.id}
                className={cn(
                  "rounded-md p-3 text-sm",
                  m.role === "user"
                    ? "ml-12 bg-primary text-primary-foreground"
                    : "mr-12 bg-muted",
                )}
              >
                <p className="mb-1 flex items-center justify-between text-xs opacity-70">
                  <span>{m.role}</span>
                  {m.role === "assistant" && (
                    <span className="font-mono">
                      {m.model} · {m.tokens_in}+{m.tokens_out}t ·{" "}
                      {formatCost(m.cost_usd)}
                    </span>
                  )}
                </p>
                <p className="whitespace-pre-wrap">{m.content}</p>

                {m.role === "assistant" && citations.length > 0 && (
                  <div className="mt-3 space-y-2 border-t border-border/50 pt-2">
                    <div className="text-xs font-medium opacity-70">
                      Sources
                    </div>
                    {citations.map((c, idx) => (
                      <div
                        key={`${c.document_id}-${c.chunk_index}-${idx}`}
                        className="rounded border border-border/60 bg-background/50 p-2 text-xs"
                      >
                        <div className="font-medium">
                          {c.title} #{c.chunk_index}{" "}
                          <span className="opacity-60">
                            (score {c.score})
                          </span>
                        </div>
                        <div className="mt-1 opacity-75">{c.snippet}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}

          {streamingReply !== null && (
            <div className="mr-12 rounded-md bg-muted p-3 text-sm">
              <p className="mb-1 flex items-center justify-between text-xs opacity-70">
                <span>assistant</span>
                <span className="font-mono">streaming…</span>
              </p>
              <p className="whitespace-pre-wrap">{streamingReply || "…"}</p>
            </div>
          )}

          <div ref={bottomRef} />
        </div>

        <form
          onSubmit={handleSend}
          className="flex gap-2 border-t border-border p-3"
        >
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type your message…"
            disabled={busy}
          />
          {busy ? (
            <Button type="button" variant="secondary" onClick={handleStop}>
              Stop
            </Button>
          ) : (
            <Button type="submit" disabled={!input.trim()}>
              Send
            </Button>
          )}
        </form>
      </div>
    </motion.section>
  );
}
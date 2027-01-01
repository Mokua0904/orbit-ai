import { apiFetch, type ApiError } from "@/lib/api";

export type Citation = {
  document_id: string;
  title: string;
  chunk_index: number;
  score: number;
  snippet: string;
};

export type Thread = {
  id: string;
  org_id: string;
  user_id: string;
  title: string;
  default_model: string | null;
  created_at: string;
  updated_at: string;
};

export type Message = {
  id: string;
  thread_id: string;
  role: string;
  content: string;
  tokens_in: number;
  tokens_out: number;
  model: string | null;
  cost_usd: string;
  extra: Record<string, unknown> & { citations?: Citation[] };
  created_at: string;
};

export type ThreadDetail = {
  thread: Thread;
  messages: Message[];
};

export type SendResult = {
  user_message: Message;
  assistant_message: Message;
  monthly_tokens_used: number;
  monthly_token_limit: number | null;
};

export type ModelInfo = {
  id: string;
  name: string;
  family: string;
  description: string;
  context_length: number;
  input_modalities: string[];
  output_modalities: string[];
  json_output: boolean;
  structured_outputs: boolean;
  free: boolean;
  deprecated: boolean;
};

export type ModelsList = {
  configured: boolean;
  default_model: string;
  models: ModelInfo[];
};

function readCookie(name: string): string | undefined {
  if (typeof document === "undefined") return undefined;
  const match = document.cookie.match(new RegExp(`(?:^|;\\s*)${name}=([^;]+)`));
  return match ? decodeURIComponent(match[1]) : undefined;
}

export const listModels = (slug: string) =>
  apiFetch<ModelsList>(`/orgs/${slug}/ai/models`);

export const listThreads = (slug: string) =>
  apiFetch<Thread[]>(`/orgs/${slug}/ai/threads`);

export const createThread = (
  slug: string,
  input: { title?: string; default_model?: string } = {},
) =>
  apiFetch<Thread>(`/orgs/${slug}/ai/threads`, {
    method: "POST",
    json: input,
  });

export const getThread = (slug: string, threadId: string) =>
  apiFetch<ThreadDetail>(`/orgs/${slug}/ai/threads/${threadId}`);

export const deleteThread = (slug: string, threadId: string) =>
  apiFetch<void>(`/orgs/${slug}/ai/threads/${threadId}`, { method: "DELETE" });

export const sendMessage = (
  slug: string,
  threadId: string,
  content: string,
  options?: { model?: string; useRag?: boolean; topK?: number },
) =>
  apiFetch<SendResult>(`/orgs/${slug}/ai/threads/${threadId}/messages`, {
    method: "POST",
    json: {
      content,
      ...(options?.model ? { model: options.model } : {}),
      use_rag: Boolean(options?.useRag),
      ...(options?.topK ? { top_k: options.topK } : {}),
    },
  });

export type StreamHandlers = {
  onUserMessage?: (message: Message) => void;
  onDelta?: (text: string) => void;
  onDone?: (result: SendResult) => void;
  onError?: (detail: string) => void;
};

export async function sendMessageStream(
  slug: string,
  threadId: string,
  content: string,
  options?: { model?: string; useRag?: boolean; topK?: number },
  handlers?: StreamHandlers,
  signal?: AbortSignal,
): Promise<void> {
  const csrf = readCookie("csrf_access_token");
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Accept: "text/event-stream",
  };
  if (csrf) headers["X-CSRF-TOKEN"] = csrf;

  const res = await fetch(`/api/backend/orgs/${slug}/ai/threads/${threadId}/messages/stream`, {
    method: "POST",
    credentials: "include",
    headers,
    signal,
    body: JSON.stringify({
      content,
      ...(options?.model ? { model: options.model } : {}),
      use_rag: Boolean(options?.useRag),
      ...(options?.topK ? { top_k: options.topK } : {}),
    }),
  });

  if (!res.ok) {
    let detail = res.statusText;
    try {
      const body = await res.json();
      detail = body?.detail ?? detail;
    } catch {
      // ignore
    }
    const err: ApiError = { status: res.status, detail };
    throw err;
  }

  if (!res.body) {
    const err: ApiError = { status: 500, detail: "Streaming not supported" };
    throw err;
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    let boundary = buffer.indexOf("\n\n");
    while (boundary !== -1) {
      const rawEvent = buffer.slice(0, boundary);
      buffer = buffer.slice(boundary + 2);
      boundary = buffer.indexOf("\n\n");

      for (const line of rawEvent.split("\n")) {
        if (!line.startsWith("data:")) continue;
        const dataStr = line.slice(5).trim();
        if (!dataStr) continue;
        let evt: Record<string, unknown>;
        try {
          evt = JSON.parse(dataStr) as Record<string, unknown>;
        } catch {
          continue;
        }
        const type = evt.type;
        if (type === "user_message" && evt.user_message) {
          handlers?.onUserMessage?.(evt.user_message as Message);
        } else if (type === "delta" && typeof evt.text === "string") {
          handlers?.onDelta?.(evt.text);
        } else if (type === "done") {
          const result: SendResult = {
            user_message: evt.user_message as Message,
            assistant_message: evt.assistant_message as Message,
            monthly_tokens_used: Number(evt.monthly_tokens_used ?? 0),
            monthly_token_limit:
              evt.monthly_token_limit === null || evt.monthly_token_limit === undefined
                ? null
                : Number(evt.monthly_token_limit),
          };
          handlers?.onDone?.(result);
        } else if (type === "error") {
          handlers?.onError?.(String(evt.detail ?? "Stream error"));
        }
      }
    }
  }
}
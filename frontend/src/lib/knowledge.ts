import { apiFetch, type ApiError } from "@/lib/api";

export type DocumentItem = {
  id: string;
  title: string;
  filename: string | null;
  mime_type: string;
  size_bytes: number;
  status: string;
  error: string | null;
  created_at: string;
};

export type Citation = {
  document_id: string;
  title: string;
  chunk_index: number;
  score: number;
  snippet: string;
};

export type AskResponse = {
  answer: string;
  model: string;
  citations: Citation[];
  tokens_in: number;
  tokens_out: number;
  cost_usd: string;
};

function readCookie(name: string): string | undefined {
  if (typeof document === "undefined") return undefined;
  const match = document.cookie.match(new RegExp(`(?:^|;\\s*)${name}=([^;]+)`));
  return match ? decodeURIComponent(match[1]) : undefined;
}

export const listDocuments = (slug: string) =>
  apiFetch<DocumentItem[]>(`/orgs/${slug}/knowledge/documents`);

export const createTextDocument = (
  slug: string,
  input: { title: string; text: string },
) =>
  apiFetch<DocumentItem>(`/orgs/${slug}/knowledge/documents`, {
    method: "POST",
    json: input,
  });

export const deleteDocument = (slug: string, docId: string) =>
  apiFetch<void>(`/orgs/${slug}/knowledge/documents/${docId}`, {
    method: "DELETE",
  });

export const askKnowledge = (
  slug: string,
  input: { question: string; top_k?: number },
) =>
  apiFetch<AskResponse>(`/orgs/${slug}/knowledge/ask`, {
    method: "POST",
    json: input,
  });

export async function uploadDocument(
  slug: string,
  file: File,
  title?: string,
): Promise<DocumentItem> {
  const form = new FormData();
  form.append("file", file);
  if (title?.trim()) form.append("title", title.trim());

  const csrf = readCookie("csrf_access_token");
  const headers: Record<string, string> = { Accept: "application/json" };
  if (csrf) headers["X-CSRF-TOKEN"] = csrf;

  const res = await fetch(`/api/backend/orgs/${slug}/knowledge/documents/upload`, {
    method: "POST",
    credentials: "include",
    headers,
    body: form,
  });

  if (!res.ok) {
    let detail = res.statusText;
    try {
      const body = await res.json();
      detail = body?.detail ?? detail;
    } catch {}
    const err: ApiError = { status: res.status, detail };
    throw err;
  }

  return (await res.json()) as DocumentItem;
}
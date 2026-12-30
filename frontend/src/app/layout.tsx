import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "OrbitAI — Multi-Tenant AI SaaS Platform",
  description:
    "Multi-tenant AI workspace with pgvector RAG knowledge base, AI chat, agents, org RBAC, API keys, audit logs, and billing hooks.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className="min-h-screen bg-background text-foreground antialiased"
        suppressHydrationWarning
      >
        {children}
      </body>
    </html>
  );
}
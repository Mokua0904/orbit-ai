"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { listMembers, type Member } from "@/lib/orgs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FeatureBadge, PageHeader } from "@/components/page-state";
import { useOrgContext } from "@/lib/org-context";
import { frontendFeatures } from "@/lib/features";

export default function OrgOverviewPage() {
  const params = useParams<{ slug: string }>();
  const slug = params?.slug as string;
  const { org } = useOrgContext();
  const [members, setMembers] = useState<Member[] | null>(null);

  useEffect(() => {
    if (!slug) return;
    listMembers(slug)
      .then(setMembers)
      .catch(() => setMembers([]));
  }, [slug]);

  const shortcuts = [
    { href: `/orgs/${slug}/knowledge`, label: "Knowledge Base", desc: "Upload documents & RAG Q&A", enabled: frontendFeatures.knowledge },
    { href: `/orgs/${slug}/ai`, label: "AI Chat", desc: "Threads, models, and agents", enabled: frontendFeatures.aiChat },
    { href: `/orgs/${slug}/ai/agents`, label: "AI Agents", desc: "Structured & tool-using agents", enabled: frontendFeatures.aiChat },
    { href: `/orgs/${slug}/api-keys`, label: "API Keys", desc: "Scoped programmatic access", enabled: frontendFeatures.apiKeys },
    { href: `/orgs/${slug}/audit-log`, label: "Audit Log", desc: "Workspace activity trail", enabled: frontendFeatures.auditLog },
    { href: `/orgs/${slug}/billing`, label: "Billing", desc: "Plans and subscriptions", enabled: frontendFeatures.stripe },
  ].filter((item) => item.enabled);

  return (
    <motion.section
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="space-y-8"
    >
      <PageHeader
        eyebrow="Workspace Overview"
        title={org?.name ?? "Workspace"}
        description="Manage your team, AI modules, and workspace configuration."
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Members</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-semibold tracking-tight">
              {members?.length ?? "-"}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Plan</CardTitle>
          </CardHeader>
          <CardContent>
            <FeatureBadge tone="accent">{org?.plan ?? "Free"}</FeatureBadge>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Status</CardTitle>
          </CardHeader>
          <CardContent>
            <FeatureBadge tone="success">Active</FeatureBadge>
          </CardContent>
        </Card>
      </div>

      {shortcuts.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-sm font-medium text-muted-foreground">Modules</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {shortcuts.map((item) => (
              <Link key={item.href} href={item.href}>
                <Card className="h-full transition hover:border-primary/60">
                  <CardHeader>
                    <CardTitle className="text-base">{item.label}</CardTitle>
                  </CardHeader>
                  <CardContent className="text-sm text-muted-foreground">
                    {item.desc}
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        </div>
      )}
    </motion.section>
  );
}
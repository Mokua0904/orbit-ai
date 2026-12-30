"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FeatureBadge, PageHeader } from "@/components/page-state";
import { frontendFeatures } from "@/lib/features";
import { useOrgContext } from "@/lib/org-context";

export default function SettingsPage() {
  const params = useParams<{ slug: string }>();
  const slug = params?.slug as string;
  const { org } = useOrgContext();

  const modules = [
    { label: "Knowledge Base", href: `/orgs/${slug}/knowledge`, enabled: frontendFeatures.knowledge },
    { label: "AI Chat", href: `/orgs/${slug}/ai`, enabled: frontendFeatures.aiChat },
    { label: "API Keys", href: `/orgs/${slug}/api-keys`, enabled: frontendFeatures.apiKeys },
    { label: "Audit Log", href: `/orgs/${slug}/audit-log`, enabled: frontendFeatures.auditLog },
    { label: "Billing", href: `/orgs/${slug}/billing`, enabled: frontendFeatures.stripe },
  ];

  return (
    <motion.section
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="space-y-8"
    >
      <PageHeader
        eyebrow="Workspace Controls"
        title="Settings"
        description="Manage workspace modules, organization details, and access."
      />

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Organization</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-2 text-sm sm:grid-cols-3">
          <div>
            <div className="text-muted-foreground">Name</div>
            <div className="font-medium">{org?.name ?? "-"}</div>
          </div>
          <div>
            <div className="text-muted-foreground">Slug</div>
            <div className="font-mono text-xs">{org?.slug ?? slug}</div>
          </div>
          <div>
            <div className="text-muted-foreground">Role</div>
            <div className="font-medium">{org?.role ?? "-"}</div>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2">
        {modules.map((m) => (
          <Card key={m.label}>
            <CardHeader>
              <CardTitle className="text-base">{m.label}</CardTitle>
            </CardHeader>
            <CardContent className="flex items-center justify-between text-sm text-muted-foreground">
              {m.enabled ? (
                <Link href={m.href} className="text-foreground underline underline-offset-4">
                  Open module
                </Link>
              ) : (
                <span>Disabled</span>
              )}
              <FeatureBadge tone={m.enabled ? "success" : "neutral"}>
                {m.enabled ? "On" : "Off"}
              </FeatureBadge>
            </CardContent>
          </Card>
        ))}
      </div>
    </motion.section>
  );
}
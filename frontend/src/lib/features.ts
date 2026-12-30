function envFlag(value: string | undefined, fallback: boolean): boolean {
  if (value === undefined || value === "") return fallback;
  return value === "true" || value === "1";
}

export const frontendFeatures = {
  apiKeys: envFlag(process.env.NEXT_PUBLIC_FEATURE_API_KEYS, true),
  auditLog: envFlag(process.env.NEXT_PUBLIC_FEATURE_AUDIT_LOG, true),
  aiChat: envFlag(process.env.NEXT_PUBLIC_FEATURE_AI_CHAT, true),
  knowledge: envFlag(process.env.NEXT_PUBLIC_FEATURE_KNOWLEDGE, true),
  stripe: envFlag(process.env.NEXT_PUBLIC_FEATURE_STRIPE, false),
};